import { and, asc, desc, eq, gte, ilike, inArray, isNotNull, isNull, lt, lte, or, sql, type SQL } from "drizzle-orm";
import type { Database } from "@/db";
import { category, subtask, tag, task, taskTag } from "@/db/schema";
import { addDays, startOfWeek } from "@/lib/dates";
import { nextDate } from "@/lib/recurrence";
import { taskInputSchema, type TaskInput } from "@/lib/validation";
import { assertOwned, NotFoundError } from "./common";

export const TASK_VIEWS = ["today", "upcoming", "inbox", "all", "completed", "archived"] as const;
export type TaskView = (typeof TASK_VIEWS)[number];

export type TaskFilters = {
  view: TaskView;
  today: string;
  q?: string;
  priority?: "low" | "medium" | "high";
  categoryId?: string;
  tag?: string;
  sort?: "manual" | "due" | "priority" | "created";
  limit?: number;
  offset?: number;
};

export type TaskWithDetails = typeof task.$inferSelect & {
  subtasks: Array<typeof subtask.$inferSelect>;
  tags: string[];
};

const PRIORITY_ORDER = sql`case ${task.priority} when 'high' then 0 when 'medium' then 1 else 2 end`;

export async function listTasks(db: Database, userId: string, f: TaskFilters): Promise<TaskWithDetails[]> {
  const where: SQL[] = [eq(task.userId, userId)];
  const notArchived = isNull(task.archivedAt);
  switch (f.view) {
    case "today":
      where.push(notArchived, eq(task.status, "open"), isNotNull(task.dueDate), lte(task.dueDate, f.today));
      break;
    case "upcoming":
      where.push(notArchived, eq(task.status, "open"), gte(task.dueDate, addDays(f.today, 1)));
      break;
    case "inbox":
      where.push(notArchived, eq(task.status, "open"), isNull(task.dueDate));
      break;
    case "all":
      where.push(notArchived, eq(task.status, "open"));
      break;
    case "completed":
      where.push(notArchived, eq(task.status, "done"));
      break;
    case "archived":
      where.push(isNotNull(task.archivedAt));
      break;
  }
  if (f.q) {
    const term = `%${f.q.replace(/[%_\\]/g, (c) => `\\${c}`)}%`;
    where.push(or(ilike(task.title, term), ilike(task.description, term))!);
  }
  if (f.priority) where.push(eq(task.priority, f.priority));
  if (f.categoryId) where.push(eq(task.categoryId, f.categoryId));
  if (f.tag) {
    where.push(
      inArray(
        task.id,
        db
          .select({ id: taskTag.taskId })
          .from(taskTag)
          .innerJoin(tag, eq(tag.id, taskTag.tagId))
          .where(and(eq(tag.userId, userId), eq(tag.name, f.tag))),
      ),
    );
  }

  const order =
    f.view === "completed"
      ? [desc(task.completedAt)]
      : f.sort === "due"
        ? [sql`${task.dueDate} asc nulls last`, sql`${task.dueTime} asc nulls last`, asc(task.sortOrder)]
        : f.sort === "priority"
          ? [PRIORITY_ORDER, sql`${task.dueDate} asc nulls last`]
          : f.sort === "created"
            ? [desc(task.createdAt)]
            : [asc(task.sortOrder), asc(task.createdAt)];

  const rows = await db
    .select()
    .from(task)
    .where(and(...where))
    .orderBy(...order)
    .limit(Math.min(f.limit ?? 100, 200))
    .offset(f.offset ?? 0);
  return attachDetails(db, userId, rows);
}

async function attachDetails(db: Database, userId: string, rows: Array<typeof task.$inferSelect>) {
  if (rows.length === 0) return [];
  const ids = rows.map((r) => r.id);
  const [subs, tags] = await Promise.all([
    db
      .select()
      .from(subtask)
      .where(and(eq(subtask.userId, userId), inArray(subtask.taskId, ids)))
      .orderBy(asc(subtask.sortOrder)),
    db
      .select({ taskId: taskTag.taskId, name: tag.name })
      .from(taskTag)
      .innerJoin(tag, eq(tag.id, taskTag.tagId))
      .where(and(eq(tag.userId, userId), inArray(taskTag.taskId, ids))),
  ]);
  return rows.map((r) => ({
    ...r,
    subtasks: subs.filter((s) => s.taskId === r.id),
    tags: tags.filter((t) => t.taskId === r.id).map((t) => t.name),
  }));
}

export async function getTask(db: Database, userId: string, id: string): Promise<TaskWithDetails> {
  const rows = await db
    .select()
    .from(task)
    .where(and(eq(task.id, id), eq(task.userId, userId)))
    .limit(1);
  if (!rows[0]) throw new NotFoundError("Task");
  return (await attachDetails(db, userId, rows))[0];
}

type Tx = Parameters<Parameters<Database["transaction"]>[0]>[0];

async function setTags(tx: Tx, userId: string, taskId: string, names: string[]) {
  await tx.delete(taskTag).where(eq(taskTag.taskId, taskId));
  const unique = [...new Set(names.map((n) => n.toLowerCase()))];
  if (unique.length === 0) return;
  await tx
    .insert(tag)
    .values(unique.map((name) => ({ userId, name })))
    .onConflictDoNothing();
  const tagRows = await tx
    .select({ id: tag.id })
    .from(tag)
    .where(and(eq(tag.userId, userId), inArray(tag.name, unique)));
  await tx.insert(taskTag).values(tagRows.map((t) => ({ taskId, tagId: t.id })));
}

async function setSubtasks(tx: Tx, userId: string, taskId: string, items: Array<{ title: string; done: boolean }>) {
  await tx.delete(subtask).where(and(eq(subtask.taskId, taskId), eq(subtask.userId, userId)));
  if (items.length === 0) return;
  await tx.insert(subtask).values(items.map((s, i) => ({ taskId, userId, title: s.title, done: s.done, sortOrder: i })));
}

export async function createTask(db: Database, userId: string, raw: TaskInput) {
  const input = taskInputSchema.parse(raw);
  await assertOwned(db, category, input.categoryId, userId, "Category");
  return db.transaction(async (tx) => {
    const [{ min }] = await tx
      .select({ min: sql<number>`coalesce(min(${task.sortOrder}), 0)` })
      .from(task)
      .where(eq(task.userId, userId));
    const id = crypto.randomUUID();
    await tx.insert(task).values({
      id,
      userId,
      title: input.title,
      description: input.description,
      dueDate: input.dueDate,
      dueTime: input.dueDate ? input.dueTime : null,
      priority: input.priority,
      categoryId: input.categoryId,
      color: input.color,
      icon: input.icon,
      stickers: input.stickers,
      recurrence: input.dueDate ? input.recurrence : null,
      seriesId: input.dueDate && input.recurrence ? id : null,
      remindMinutesBefore: input.remindMinutesBefore ?? null,
      remindEveryMinutes: input.dueDate ? (input.remindEveryMinutes ?? null) : null,
      sortOrder: Number(min) - 1,
    });
    await setTags(tx, userId, id, input.tags);
    await setSubtasks(tx, userId, id, input.subtasks);
    return id;
  });
}

export async function updateTask(db: Database, userId: string, id: string, raw: TaskInput) {
  const input = taskInputSchema.parse(raw);
  await assertOwned(db, category, input.categoryId, userId, "Category");
  const existing = await getTask(db, userId, id);
  await db.transaction(async (tx) => {
    const recurrence = input.dueDate ? input.recurrence : null;
    await tx
      .update(task)
      .set({
        title: input.title,
        description: input.description,
        dueDate: input.dueDate,
        dueTime: input.dueDate ? input.dueTime : null,
        priority: input.priority,
        categoryId: input.categoryId,
        color: input.color,
        icon: input.icon,
        stickers: input.stickers,
        recurrence,
        seriesId: recurrence ? (existing.seriesId ?? existing.id) : null,
        remindMinutesBefore: input.remindMinutesBefore ?? null,
        remindEveryMinutes: input.dueDate ? (input.remindEveryMinutes ?? null) : null,
      })
      .where(and(eq(task.id, id), eq(task.userId, userId)));
    await setTags(tx, userId, id, input.tags);
    await setSubtasks(tx, userId, id, input.subtasks);
  });
}

/**
 * Completes/uncompletes a task. Completing a recurring task creates the next instance once —
 * the (series_id, due_date) unique index makes repeated toggles idempotent.
 */
export async function setTaskDone(db: Database, userId: string, id: string, done: boolean) {
  return db.transaction(async (tx) => {
    const [t] = await tx
      .update(task)
      .set({ status: done ? "done" : "open", completedAt: done ? new Date() : null })
      .where(and(eq(task.id, id), eq(task.userId, userId)))
      .returning();
    if (!t) throw new NotFoundError("Task");
    let nextId: string | null = null;
    if (done && t.recurrence && t.dueDate && t.seriesId) {
      let due = nextDate(t.dueDate, t.recurrence);
      if (t.recurrence.until && due > t.recurrence.until) return { nextId: null };
      const subs = await tx.select().from(subtask).where(eq(subtask.taskId, t.id));
      const tagIds = await tx.select({ tagId: taskTag.tagId }).from(taskTag).where(eq(taskTag.taskId, t.id));
      // Skip any instance that already exists (e.g. completed, reopened, completed again).
      for (let i = 0; i < 3; i++) {
        const [created] = await tx
          .insert(task)
          .values({
            userId,
            title: t.title,
            description: t.description,
            dueDate: due,
            dueTime: t.dueTime,
            priority: t.priority,
            categoryId: t.categoryId,
            color: t.color,
            icon: t.icon,
            stickers: t.stickers,
            recurrence: t.recurrence,
            seriesId: t.seriesId,
            remindMinutesBefore: t.remindMinutesBefore,
            remindEveryMinutes: t.remindEveryMinutes,
            sortOrder: t.sortOrder,
          })
          .onConflictDoNothing()
          .returning({ id: task.id });
        if (created) {
          nextId = created.id;
          if (subs.length)
            await tx.insert(subtask).values(subs.map((s) => ({ taskId: created.id, userId, title: s.title, sortOrder: s.sortOrder })));
          if (tagIds.length) await tx.insert(taskTag).values(tagIds.map((x) => ({ taskId: created.id, tagId: x.tagId })));
          break;
        }
        const [open] = await tx
          .select({ id: task.id, status: task.status })
          .from(task)
          .where(and(eq(task.seriesId, t.seriesId), eq(task.dueDate, due), eq(task.userId, userId)));
        if (open?.status === "open") break; // next instance already waiting
        due = nextDate(due, t.recurrence);
      }
    }
    return { nextId };
  });
}

export async function setSubtaskDone(db: Database, userId: string, subtaskId: string, done: boolean) {
  const res = await db
    .update(subtask)
    .set({ done })
    .where(and(eq(subtask.id, subtaskId), eq(subtask.userId, userId)))
    .returning({ id: subtask.id });
  if (!res.length) throw new NotFoundError("Subtask");
}

export async function addSubtasks(db: Database, userId: string, taskId: string, titles: string[]) {
  const t = await getTask(db, userId, taskId);
  const start = t.subtasks.length;
  const clean = titles.map((s) => s.trim().slice(0, 200)).filter(Boolean).slice(0, 20);
  if (clean.length === 0) return;
  await db.insert(subtask).values(clean.map((title, i) => ({ taskId, userId, title, sortOrder: start + i })));
}

export async function archiveTask(db: Database, userId: string, id: string, archived: boolean) {
  const res = await db
    .update(task)
    .set({ archivedAt: archived ? new Date() : null })
    .where(and(eq(task.id, id), eq(task.userId, userId)))
    .returning({ id: task.id });
  if (!res.length) throw new NotFoundError("Task");
}

export async function deleteTask(db: Database, userId: string, id: string) {
  const res = await db
    .delete(task)
    .where(and(eq(task.id, id), eq(task.userId, userId)))
    .returning({ id: task.id });
  if (!res.length) throw new NotFoundError("Task");
}

/** Persists a manual order. Only the caller's own tasks are touched. */
export async function reorderTasks(db: Database, userId: string, orderedIds: string[]) {
  const ids = orderedIds.slice(0, 500);
  await db.transaction(async (tx) => {
    for (const [i, id] of ids.entries()) {
      await tx
        .update(task)
        .set({ sortOrder: i })
        .where(and(eq(task.id, id), eq(task.userId, userId)));
    }
  });
}

export async function rescheduleTasks(db: Database, userId: string, ids: string[], dueDate: string | null) {
  if (ids.length === 0) return 0;
  const res = await db
    .update(task)
    .set({ dueDate })
    .where(and(eq(task.userId, userId), inArray(task.id, ids.slice(0, 500)), eq(task.status, "open")))
    .returning({ id: task.id });
  return res.length;
}

/**
 * "Reset my day": keeps the most important few tasks for today (high priority first, then
 * the earliest due) and gently moves the rest of today's + overdue tasks to tomorrow.
 */
export async function planResetDay(db: Database, userId: string, today: string, keep = 3) {
  const open = await db
    .select({ id: task.id, title: task.title, priority: task.priority, dueDate: task.dueDate, icon: task.icon })
    .from(task)
    .where(
      and(eq(task.userId, userId), eq(task.status, "open"), isNull(task.archivedAt), isNotNull(task.dueDate), lte(task.dueDate, today)),
    )
    .orderBy(PRIORITY_ORDER, asc(task.dueDate), asc(task.sortOrder));
  return { keep: open.slice(0, keep), move: open.slice(keep), tomorrow: addDays(today, 1) };
}

export async function applyResetDay(db: Database, userId: string, today: string, keep = 3) {
  const plan = await planResetDay(db, userId, today, keep);
  await db.transaction(async (tx) => {
    if (plan.keep.length)
      await tx
        .update(task)
        .set({ dueDate: today })
        .where(and(eq(task.userId, userId), inArray(task.id, plan.keep.map((t) => t.id))));
    if (plan.move.length)
      await tx
        .update(task)
        .set({ dueDate: plan.tomorrow })
        .where(and(eq(task.userId, userId), inArray(task.id, plan.move.map((t) => t.id))));
  });
  return plan;
}

/** Suggests tasks that fit the user's current energy (1–5). */
export async function suggestTasksForEnergy(db: Database, userId: string, today: string, energy: number) {
  const open = await listTasks(db, userId, { view: "all", today, sort: "due", limit: 60 });
  const effort = (t: TaskWithDetails) =>
    (t.priority === "high" ? 2 : t.priority === "medium" ? 1 : 0) + Math.min(2, t.subtasks.filter((s) => !s.done).length / 3);
  const sorted = [...open].sort((a, b) => (energy <= 2 ? effort(a) - effort(b) : effort(b) - effort(a)));
  return sorted.slice(0, energy <= 2 ? 2 : energy === 3 ? 3 : 4);
}

export async function taskStats(db: Database, userId: string, today: string, weekStartsOn = 1, timeZone = "UTC") {
  const weekStart = startOfWeek(today, weekStartsOn);
  const since = addDays(today, -29);
  const [counts] = await db
    .select({
      dueToday: sql<number>`count(*) filter (where ${task.status} = 'open' and ${task.dueDate} = ${today} and ${task.archivedAt} is null)`,
      overdue: sql<number>`count(*) filter (where ${task.status} = 'open' and ${task.dueDate} < ${today} and ${task.archivedAt} is null)`,
      open: sql<number>`count(*) filter (where ${task.status} = 'open' and ${task.archivedAt} is null)`,
    })
    .from(task)
    .where(eq(task.userId, userId));

  // Completions per local day (in the user's time zone) for the last 30 days.
  const done = await db
    .select({
      day: sql<string>`to_char(${task.completedAt} at time zone ${timeZone}, 'YYYY-MM-DD')`,
      count: sql<number>`count(*)`,
    })
    .from(task)
    .where(and(eq(task.userId, userId), eq(task.status, "done"), gte(task.completedAt, new Date(`${addDays(since, -1)}T00:00:00Z`))))
    .groupBy(sql`1`);
  const byDay = new Map(done.map((d) => [d.day, Number(d.count)]));
  const last30 = Array.from({ length: 30 }, (_, i) => {
    const day = addDays(since, i);
    return { day, completed: byDay.get(day) ?? 0 };
  });

  const [{ dueTodayTotal, doneToday }] = await db
    .select({
      dueTodayTotal: sql<number>`count(*) filter (where ${task.dueDate} = ${today} and ${task.archivedAt} is null)`,
      doneToday: sql<number>`count(*) filter (where ${task.dueDate} = ${today} and ${task.status} = 'done' and ${task.archivedAt} is null)`,
    })
    .from(task)
    .where(eq(task.userId, userId));

  return {
    dueToday: Number(counts.dueToday),
    overdue: Number(counts.overdue),
    open: Number(counts.open),
    todayTotal: Number(dueTodayTotal),
    todayDone: Number(doneToday),
    completedToday: byDay.get(today) ?? 0,
    completedThisWeek: last30.filter((d) => d.day >= weekStart).reduce((a, d) => a + d.completed, 0),
    week: Array.from({ length: 7 }, (_, i) => {
      const day = addDays(weekStart, i);
      return { day, completed: byDay.get(day) ?? 0 };
    }),
    last30,
  };
}

export async function listUserTags(db: Database, userId: string) {
  return db.select({ name: tag.name }).from(tag).where(eq(tag.userId, userId)).orderBy(asc(tag.name));
}

/** Open tasks that have a due date in range (for the calendar). */
export async function tasksInRange(db: Database, userId: string, start: string, end: string) {
  return db
    .select({
      id: task.id,
      title: task.title,
      dueDate: task.dueDate,
      dueTime: task.dueTime,
      status: task.status,
      icon: task.icon,
      color: task.color,
      priority: task.priority,
    })
    .from(task)
    .where(and(eq(task.userId, userId), isNull(task.archivedAt), gte(task.dueDate, start), lte(task.dueDate, end)))
    .orderBy(asc(task.dueDate), sql`${task.dueTime} asc nulls last`);
}

export async function overdueCount(db: Database, userId: string, today: string) {
  const [r] = await db
    .select({ n: sql<number>`count(*)` })
    .from(task)
    .where(and(eq(task.userId, userId), eq(task.status, "open"), isNull(task.archivedAt), lt(task.dueDate, today)));
  return Number(r.n);
}

