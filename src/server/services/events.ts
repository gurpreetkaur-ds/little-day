import { and, asc, eq, gte, inArray, isNotNull, isNull, lte, or, sql } from "drizzle-orm";
import type { Database } from "@/db";
import { event, financeTransaction, reminder, task } from "@/db/schema";
import { addDays, diffDays, zonedToUtc } from "@/lib/dates";
import { expandOccurrences, type Occurrence } from "@/lib/recurrence";
import { eventInputSchema, type EventInput } from "@/lib/validation";
import { assertOwned, NotFoundError, UserError } from "./common";

export type EventRow = typeof event.$inferSelect;
export type EventOccurrence = Occurrence & { event: EventRow; reminders: number[] };

async function remindersFor(db: Database, userId: string, eventIds: string[]) {
  if (eventIds.length === 0) return new Map<string, number[]>();
  const rows = await db
    .select({ eventId: reminder.eventId, minutes: reminder.minutesBefore })
    .from(reminder)
    .where(and(eq(reminder.userId, userId), inArray(reminder.eventId, eventIds)));
  const map = new Map<string, number[]>();
  for (const r of rows) {
    if (!r.eventId) continue;
    map.set(r.eventId, [...(map.get(r.eventId) ?? []), r.minutes].sort((a, b) => a - b));
  }
  return map;
}

/** Expands every event (recurring or not) that touches [start, end]. Never writes rows. */
export async function listOccurrences(db: Database, userId: string, start: string, end: string): Promise<EventOccurrence[]> {
  const candidates = await db
    .select()
    .from(event)
    .where(
      and(
        eq(event.userId, userId),
        lte(event.startDate, end),
        or(
          isNotNull(event.recurrence),
          gte(sql`coalesce(${event.endDate}, ${event.startDate})`, start),
        ),
      ),
    );
  const rem = await remindersFor(db, userId, candidates.map((c) => c.id));
  const out: EventOccurrence[] = [];
  for (const ev of candidates) {
    for (const occ of expandOccurrences(ev, start, end)) {
      out.push({ ...occ, event: ev, reminders: rem.get(ev.id) ?? [] });
    }
  }
  return out.sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime() || Number(b.event.allDay) - Number(a.event.allDay));
}

export async function getEvent(db: Database, userId: string, id: string) {
  const [ev] = await db.select().from(event).where(and(eq(event.id, id), eq(event.userId, userId)));
  if (!ev) throw new NotFoundError("Event");
  const rem = await remindersFor(db, userId, [id]);
  return { ...ev, reminders: rem.get(id) ?? [] };
}

function rowFromInput(input: ReturnType<typeof eventInputSchema.parse>) {
  const startTime = input.allDay ? null : input.startTime;
  return {
    title: input.title,
    description: input.description,
    kind: input.kind,
    customKind: input.kind === "custom" ? input.customKind : null,
    location: input.location,
    allDay: input.allDay,
    startDate: input.startDate,
    startTime,
    endDate: input.endDate ?? input.startDate,
    endTime: input.allDay ? null : (input.endTime ?? startTime),
    timeZone: input.timeZone,
    startsAt: zonedToUtc(input.startDate, startTime, input.timeZone),
    // Birthdays repeat yearly by default.
    recurrence: input.recurrence ?? (input.kind === "birthday" ? { freq: "yearly" as const, interval: 1 } : null),
    color: input.color,
    icon: input.icon,
    stickers: input.stickers,
    notes: input.notes,
    linkedTaskId: input.linkedTaskId,
  };
}

type Tx = Parameters<Parameters<Database["transaction"]>[0]>[0];

/** Replaces reminders atomically — editing an event can never leave duplicate reminders. */
async function replaceReminders(tx: Tx, userId: string, eventId: string, minutes: number[]) {
  await tx.delete(reminder).where(and(eq(reminder.eventId, eventId), eq(reminder.userId, userId)));
  const unique = [...new Set(minutes)];
  if (unique.length) await tx.insert(reminder).values(unique.map((m) => ({ userId, eventId, minutesBefore: m })));
}

export async function createEvent(db: Database, userId: string, raw: EventInput, extra: { sourceTransactionId?: string } = {}) {
  const input = eventInputSchema.parse(raw);
  await assertOwned(db, task, input.linkedTaskId, userId, "Task");
  return db.transaction(async (tx) => {
    const [row] = await tx
      .insert(event)
      .values({ ...rowFromInput(input), userId, sourceTransactionId: extra.sourceTransactionId ?? null })
      .returning({ id: event.id });
    await replaceReminders(tx, userId, row.id, input.reminders);
    return row.id;
  });
}

export async function updateEvent(db: Database, userId: string, id: string, raw: EventInput) {
  const input = eventInputSchema.parse(raw);
  await assertOwned(db, task, input.linkedTaskId, userId, "Task");
  await db.transaction(async (tx) => {
    const res = await tx
      .update(event)
      .set(rowFromInput(input))
      .where(and(eq(event.id, id), eq(event.userId, userId)))
      .returning({ id: event.id });
    if (!res.length) throw new NotFoundError("Event");
    await replaceReminders(tx, userId, id, input.reminders);
  });
}

/** Deletes a whole series, or hides a single occurrence of a recurring event. */
export async function deleteEvent(db: Database, userId: string, id: string, occurrenceDate?: string) {
  const ev = await getEvent(db, userId, id);
  if (occurrenceDate && ev.recurrence) {
    const exDates = [...new Set([...ev.exDates, occurrenceDate])].slice(-500);
    await db.update(event).set({ exDates }).where(and(eq(event.id, id), eq(event.userId, userId)));
    return;
  }
  await db.delete(event).where(and(eq(event.id, id), eq(event.userId, userId)));
}

export async function duplicateEvent(db: Database, userId: string, id: string) {
  const ev = await getEvent(db, userId, id);
  return db.transaction(async (tx) => {
    const { id: _id, createdAt: _c, updatedAt: _u, sourceTransactionId: _s, reminders, ...rest } = ev;
    const [row] = await tx
      .insert(event)
      .values({ ...rest, title: `${ev.title} (copy)`, exDates: [] })
      .returning({ id: event.id });
    await replaceReminders(tx, userId, row.id, reminders);
    return row.id;
  });
}

/**
 * Moves an event to a new date. For a recurring series with `occurrenceDate`, only that
 * occurrence moves: it's excluded from the series and recreated as a one-off — in one transaction.
 */
export async function rescheduleEvent(db: Database, userId: string, id: string, newDate: string, occurrenceDate?: string) {
  const ev = await getEvent(db, userId, id);
  const span = diffDays(ev.startDate, ev.endDate ?? ev.startDate);
  if (ev.recurrence && occurrenceDate) {
    return db.transaction(async (tx) => {
      await tx
        .update(event)
        .set({ exDates: [...new Set([...ev.exDates, occurrenceDate])] })
        .where(and(eq(event.id, id), eq(event.userId, userId)));
      const { id: _id, createdAt: _c, updatedAt: _u, sourceTransactionId: _s, reminders, ...rest } = ev;
      const [row] = await tx
        .insert(event)
        .values({
          ...rest,
          startDate: newDate,
          endDate: addDays(newDate, span),
          startsAt: zonedToUtc(newDate, ev.startTime, ev.timeZone),
          recurrence: null,
          exDates: [],
        })
        .returning({ id: event.id });
      await replaceReminders(tx, userId, row.id, reminders);
      return row.id;
    });
  }
  await db
    .update(event)
    .set({ startDate: newDate, endDate: addDays(newDate, span), startsAt: zonedToUtc(newDate, ev.startTime, ev.timeZone) })
    .where(and(eq(event.id, id), eq(event.userId, userId)));
  return id;
}

export async function upcomingBirthdays(db: Database, userId: string, today: string, days = 60) {
  const occ = await listOccurrences(db, userId, today, addDays(today, days));
  return occ
    .filter((o) => o.event.kind === "birthday")
    .map((o) => ({ id: o.event.id, title: o.event.title, date: o.date, inDays: diffDays(today, o.date), icon: o.event.icon }));
}

/** Recurring bills/subscriptions without a reminder yet — suggestions only, never auto-created. */
export async function billReminderSuggestions(db: Database, userId: string) {
  return db
    .select({
      id: financeTransaction.id,
      title: financeTransaction.title,
      amountMinor: financeTransaction.amountMinor,
      currency: financeTransaction.currency,
      occurredOn: financeTransaction.occurredOn,
      recurrence: financeTransaction.recurrence,
      icon: financeTransaction.icon,
    })
    .from(financeTransaction)
    .leftJoin(event, and(eq(event.sourceTransactionId, financeTransaction.id), eq(event.userId, userId)))
    .where(
      and(
        eq(financeTransaction.userId, userId),
        eq(financeTransaction.type, "expense"),
        eq(financeTransaction.isRecurring, true),
        isNull(event.id),
      ),
    )
    .orderBy(asc(financeTransaction.occurredOn))
    .limit(10);
}

/** Creates a bill reminder from a recurring transaction, after explicit user approval. Idempotent. */
export async function acceptBillReminder(db: Database, userId: string, transactionId: string, timeZone: string) {
  const [tx] = await db
    .select()
    .from(financeTransaction)
    .where(and(eq(financeTransaction.id, transactionId), eq(financeTransaction.userId, userId)));
  if (!tx) throw new NotFoundError("Transaction");
  if (!tx.isRecurring) throw new UserError("Only recurring payments can become bill reminders");
  const [existing] = await db
    .select({ id: event.id })
    .from(event)
    .where(and(eq(event.userId, userId), eq(event.sourceTransactionId, tx.id)));
  if (existing) return existing.id;
  const rule = tx.recurrence ?? { freq: "monthly" as const, interval: 1 };
  return createEvent(
    db,
    userId,
    {
      title: `Pay ${tx.title}`,
      kind: "bill",
      allDay: true,
      startDate: tx.occurredOn,
      timeZone,
      recurrence: { freq: rule.freq, interval: rule.interval },
      reminders: [1440],
      icon: tx.icon ?? "🧾",
      color: "butter",
      stickers: [],
    },
    { sourceTransactionId: tx.id },
  );
}
