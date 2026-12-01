"use client";

import { CalendarClock, ChevronLeft, ChevronRight, Copy, MapPin, Pencil, Plus, Repeat, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { acceptBillReminderAction, deleteEventAction, duplicateEventAction, rescheduleEventAction } from "@/app/actions/events";
import { setTaskDoneAction } from "@/app/actions/tasks";
import { useAppData } from "@/components/app/app-data";
import { ResponsiveDialog } from "@/components/app/dialogs";
import { EmptyState, Panel, PanelTitle } from "@/components/app/primitives";
import { useQuickAdd } from "@/components/app/quick-add";
import { StickerImage, StickerLayer } from "@/components/stickers/sticker-layer";
import { StickerArt } from "@/components/stickers/sticker-art";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Recurrence, StickerPlacement } from "@/db/schema";
import { addDays, formatDateLabel, formatTimeLabel, shiftMonth, weekday } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { describeRecurrence } from "@/lib/recurrence";
import { cn } from "@/lib/utils";
import { StickerText } from "@/components/stickers/inline-stickers";
import { EVENT_KIND_META, type EventDraft } from "./event-editor";

export type ClientEvent = {
  id: string;
  title: string;
  description: string | null;
  kind: EventDraft["kind"];
  customKind: string | null;
  location: string | null;
  allDay: boolean;
  startDate: string;
  startTime: string | null;
  endDate: string | null;
  endTime: string | null;
  timeZone: string;
  recurrence: Recurrence | null;
  color: string | null;
  icon: string | null;
  stickers: StickerPlacement[];
  notes: string | null;
  linkedTaskId: string | null;
  reminders: number[];
};

export type ClientOccurrence = {
  key: string;
  /** Occurrence date in the event's own zone — used for series exceptions. */
  occurrenceDate: string;
  /** Display date in the viewer's zone */
  date: string;
  endDate: string;
  /** Local display times in the viewer's zone */
  start: string | null;
  end: string | null;
  event: ClientEvent;
};

export type ClientTask = { id: string; title: string; dueDate: string | null; dueTime: string | null; status: string; icon: string | null; color: string | null };

type Props = {
  view: "month" | "week" | "day" | "agenda";
  date: string;
  rangeStart: string;
  rangeEnd: string;
  occurrences: ClientOccurrence[];
  tasks: ClientTask[];
  birthdays: Array<{ id: string; title: string; date: string; inDays: number; icon: string | null }>;
  billSuggestions: Array<{ id: string; title: string; amountMinor: number; currency: string; occurredOn: string; icon: string | null }>;
};

function eventToDraft(e: ClientEvent): Partial<EventDraft> {
  return {
    id: e.id,
    title: e.title,
    description: e.description ?? "",
    kind: e.kind,
    customKind: e.customKind ?? "",
    location: e.location ?? "",
    allDay: e.allDay,
    startDate: e.startDate,
    startTime: e.startTime ?? "09:00",
    endDate: e.endDate ?? e.startDate,
    endTime: e.endTime ?? "10:00",
    timeZone: e.timeZone,
    recurrence: e.recurrence,
    reminders: e.reminders,
    color: e.color,
    icon: e.icon,
    stickers: e.stickers,
    notes: e.notes ?? "",
    linkedTaskId: e.linkedTaskId ?? "",
  };
}

export function CalendarView(p: Props) {
  const router = useRouter();
  const qa = useQuickAdd();
  const { today, prefs } = useAppData();
  const [selected, setSelected] = useState<ClientOccurrence | null>(null);

  const go = (view: string, date: string) => router.push(`/calendar?view=${view}&date=${date}`, { scroll: false });
  const step = (dir: -1 | 1) => {
    if (p.view === "month") go("month", `${shiftMonth(p.date.slice(0, 7), dir)}-01`);
    else if (p.view === "week") go("week", addDays(p.date, 7 * dir));
    else if (p.view === "day") go("day", addDays(p.date, dir));
    else go("agenda", addDays(p.date, 30 * dir));
  };

  const byDate = new Map<string, ClientOccurrence[]>();
  for (const o of p.occurrences) {
    // multi-day events appear on every day they cover
    for (let d = o.date; d <= o.endDate && d <= p.rangeEnd; d = addDays(d, 1)) {
      if (d < p.rangeStart) continue;
      byDate.set(d, [...(byDate.get(d) ?? []), o]);
    }
  }
  const tasksByDate = new Map<string, ClientTask[]>();
  for (const t of p.tasks) if (t.dueDate) tasksByDate.set(t.dueDate, [...(tasksByDate.get(t.dueDate) ?? []), t]);

  const title =
    p.view === "month"
      ? formatDateLabel(p.date, { month: "long", year: "numeric" })
      : p.view === "week"
        ? `${formatDateLabel(p.rangeStart, { month: "short", day: "numeric" })} – ${formatDateLabel(p.rangeEnd, { month: "short", day: "numeric" })}`
        : p.view === "day"
          ? formatDateLabel(p.date, { weekday: "long", month: "long", day: "numeric" })
          : "Upcoming";

  return (
    <div className="grid gap-5 xl:grid-cols-[1fr_300px]">
      <div className="min-w-0">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <div className="flex items-center">
            <Button variant="ghost" size="icon" aria-label="Previous" onClick={() => step(-1)}>
              <ChevronLeft />
            </Button>
            <Button variant="ghost" size="icon" aria-label="Next" onClick={() => step(1)}>
              <ChevronRight />
            </Button>
          </div>
          <h2 className="min-w-0 flex-1 truncate text-lg font-semibold" aria-live="polite">
            {title}
          </h2>
          <Button variant="outline" size="sm" onClick={() => go(p.view, today)}>
            Today
          </Button>
          <div className="flex w-full rounded-xl bg-muted p-1 sm:w-auto" role="tablist" aria-label="Calendar view">
            {(["month", "week", "day", "agenda"] as const).map((v) => (
              <button
                key={v}
                role="tab"
                aria-selected={p.view === v}
                onClick={() => go(v, p.date)}
                className={cn("flex-1 rounded-lg px-3 py-1.5 text-sm font-medium capitalize sm:flex-none", p.view === v ? "bg-background shadow-sm" : "text-muted-foreground")}
              >
                {v}
              </button>
            ))}
          </div>
        </div>

        {p.view === "month" && <MonthGrid {...p} byDate={byDate} tasksByDate={tasksByDate} onPick={(d) => go("day", d)} weekStartsOn={prefs.weekStartsOn} today={today} />}
        {(p.view === "week" || p.view === "day" || p.view === "agenda") && (
          <AgendaList
            days={p.view === "day" ? [p.date] : Array.from({ length: Math.min(60, Math.round((Date.parse(p.rangeEnd) - Date.parse(p.rangeStart)) / 864e5) + 1) }, (_, i) => addDays(p.rangeStart, i))}
            byDate={byDate}
            tasksByDate={tasksByDate}
            today={today}
            hideEmpty={p.view === "agenda"}
            onSelect={setSelected}
            onAdd={(d) => qa.openEvent({ startDate: d, endDate: d })}
          />
        )}
      </div>

      <aside className="grid content-start gap-5">
        <Button onClick={() => qa.openEvent({ startDate: p.view === "month" ? today : p.date, endDate: p.view === "month" ? today : p.date })}>
          <Plus /> New event
        </Button>

        <Panel>
          <PanelTitle>Birthdays 🎂</PanelTitle>
          {p.birthdays.length === 0 ? (
            <p className="text-sm text-muted-foreground">Add birthdays and they&apos;ll count down here.</p>
          ) : (
            <ul className="grid gap-2">
              {p.birthdays.slice(0, 5).map((b) => (
                <li key={`${b.id}-${b.date}`} className="flex items-center gap-3">
                  <StickerArt name={b.inDays === 0 ? "balloon" : "cake"} size={30} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{b.title}</p>
                    <p className="text-xs text-muted-foreground">{formatDateLabel(b.date, { month: "short", day: "numeric" })}</p>
                  </div>
                  <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-medium text-accent-foreground">
                    {b.inDays === 0 ? "Today!" : `${b.inDays}d`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        {p.billSuggestions.length > 0 && <BillSuggestions items={p.billSuggestions} />}
      </aside>

      {selected && <OccurrenceDialog occ={selected} onClose={() => setSelected(null)} onEdit={() => { qa.openEvent(eventToDraft(selected.event)); setSelected(null); }} />}
    </div>
  );
}

function MonthGrid({
  date,
  byDate,
  tasksByDate,
  onPick,
  weekStartsOn,
  today,
  rangeStart,
}: Props & {
  byDate: Map<string, ClientOccurrence[]>;
  tasksByDate: Map<string, ClientTask[]>;
  onPick: (d: string) => void;
  weekStartsOn: number;
  today: string;
}) {
  const month = date.slice(0, 7);
  const days = Array.from({ length: 42 }, (_, i) => addDays(rangeStart, i));
  const weeks = days.at(35)!.slice(0, 7) > month ? 5 : 6;
  const labels = Array.from({ length: 7 }, (_, i) => formatDateLabel(addDays("2023-01-01", (weekStartsOn + i) % 7), { weekday: "short" }));
  return (
    <div className="overflow-hidden rounded-2xl border bg-card shadow-soft">
      <div className="grid grid-cols-7 border-b bg-muted/40 text-center text-xs font-medium text-muted-foreground">
        {labels.map((l) => (
          <div key={l} className="py-2">
            <span className="sm:hidden">{l.slice(0, 1)}</span>
            <span className="hidden sm:inline">{l}</span>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7">
        {days.slice(0, weeks * 7).map((d) => {
          const occ = byDate.get(d) ?? [];
          const tks = (tasksByDate.get(d) ?? []).filter((t) => t.status === "open");
          const inMonth = d.slice(0, 7) === month;
          const firstSticker = occ.find((o) => o.event.stickers.length)?.event.stickers[0];
          const label = `${formatDateLabel(d, { weekday: "long", month: "long", day: "numeric" })}: ${occ.length} event${occ.length === 1 ? "" : "s"}, ${tks.length} task${tks.length === 1 ? "" : "s"}`;
          return (
            <button
              key={d}
              type="button"
              onClick={() => onPick(d)}
              aria-label={label}
              className={cn(
                "relative flex min-h-16 flex-col items-stretch gap-0.5 border-r border-b p-1 text-left transition last:border-r-0 hover:bg-muted/50 sm:min-h-24 sm:p-1.5 [&:nth-child(7n)]:border-r-0",
                !inMonth && "bg-muted/30 text-muted-foreground/70",
              )}
            >
              <span
                className={cn(
                  "tabular grid size-6 place-items-center self-start rounded-full text-xs sm:text-[13px]",
                  d === today && "bg-primary font-semibold text-primary-foreground",
                  weekday(d) === 0 && d !== today && "text-muted-foreground",
                )}
              >
                {Number(d.slice(8))}
              </span>
              {firstSticker && (
                <span className="pointer-events-none absolute top-0.5 right-0.5 hidden sm:block" aria-hidden>
                  <StickerImage refId={firstSticker.ref} size={20} />
                </span>
              )}
              <span className="hidden flex-col gap-0.5 sm:flex">
                {occ.slice(0, 3).map((o) => (
                  <span key={o.key} data-tone={o.event.color ?? EVENT_KIND_META[o.event.kind].color} className="truncate rounded-md bg-[var(--tone-soft)] px-1.5 py-0.5 text-[11px] text-[var(--tone-ink)]">
                    {o.event.icon} {o.event.title}
                  </span>
                ))}
                {tks.slice(0, Math.max(0, 3 - occ.length)).map((t) => (
                  <span key={t.id} className="truncate px-1 text-[11px] text-muted-foreground">
                    ◦ {t.title}
                  </span>
                ))}
                {occ.length + tks.length > 3 && <span className="px-1 text-[10px] text-muted-foreground">+{occ.length + tks.length - 3} more</span>}
              </span>
              <span className="mt-auto flex flex-wrap gap-0.5 sm:hidden" aria-hidden>
                {occ.slice(0, 3).map((o) => (
                  <span key={o.key} data-tone={o.event.color ?? EVENT_KIND_META[o.event.kind].color} className="size-1.5 rounded-full bg-[var(--tone)]" />
                ))}
                {tks.length > 0 && <span className="size-1.5 rounded-full border border-muted-foreground" />}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function AgendaList({
  days,
  byDate,
  tasksByDate,
  today,
  hideEmpty,
  onSelect,
  onAdd,
}: {
  days: string[];
  byDate: Map<string, ClientOccurrence[]>;
  tasksByDate: Map<string, ClientTask[]>;
  today: string;
  hideEmpty: boolean;
  onSelect: (o: ClientOccurrence) => void;
  onAdd: (d: string) => void;
}) {
  const [, start] = useTransition();
  const visible = hideEmpty ? days.filter((d) => byDate.get(d)?.length || tasksByDate.get(d)?.length) : days;
  if (visible.length === 0) return <EmptyState sticker="cloud" title="Nothing planned" >Your calendar is wide open.</EmptyState>;
  return (
    <ol className="grid gap-4">
      {visible.map((d) => {
        const occ = byDate.get(d) ?? [];
        const tks = tasksByDate.get(d) ?? [];
        return (
          <li key={d}>
            <div className="mb-2 flex items-center gap-2">
              <h3 className={cn("text-sm font-semibold", d === today && "text-primary")}>
                {d === today ? "Today · " : ""}
                {formatDateLabel(d, { weekday: "long", month: "short", day: "numeric" })}
              </h3>
              <Button variant="ghost" size="icon-sm" className="ml-auto" aria-label={`Add event on ${d}`} onClick={() => onAdd(d)}>
                <Plus />
              </Button>
            </div>
            {occ.length === 0 && tks.length === 0 ? (
              <p className="rounded-xl border border-dashed px-3 py-3 text-sm text-muted-foreground">Free day</p>
            ) : (
              <ul className="grid gap-2">
                {occ.map((o) => (
                  <li key={o.key}>
                    <button
                      type="button"
                      onClick={() => onSelect(o)}
                      data-tone={o.event.color ?? EVENT_KIND_META[o.event.kind].color}
                      className="relative flex w-full items-start gap-3 rounded-2xl border bg-card p-3 text-left shadow-soft transition hover:bg-muted/40"
                    >
                      <StickerLayer stickers={o.event.stickers} />
                      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[var(--tone-soft)] text-lg" aria-hidden>
                        {o.event.icon ?? EVENT_KIND_META[o.event.kind].icon}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">{o.event.title}</span>
                        <span className="block text-xs text-muted-foreground">
                          {o.event.allDay ? "All day" : `${formatTimeLabel(o.start!)}${o.end && o.end !== o.start ? ` – ${formatTimeLabel(o.end)}` : ""}`}
                          {o.event.location && ` · ${o.event.location}`}
                        </span>
                      </span>
                      {o.event.recurrence && <Repeat className="mt-1 size-3.5 text-muted-foreground" aria-label="Repeats" />}
                    </button>
                  </li>
                ))}
                {tks.map((t) => (
                  <li key={t.id} className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm">
                    <input
                      type="checkbox"
                      className="size-4 accent-[var(--primary)]"
                      defaultChecked={t.status === "done"}
                      aria-label={`Complete ${t.title}`}
                      onChange={(e) => start(async () => void (await setTaskDoneAction(t.id, e.target.checked)))}
                    />
                    <span className={cn("flex-1 truncate", t.status === "done" && "text-muted-foreground line-through")}>
                      {t.icon} {t.title}
                    </span>
                    {t.dueTime && <span className="text-xs text-muted-foreground">{formatTimeLabel(t.dueTime)}</span>}
                  </li>
                ))}
              </ul>
            )}
          </li>
        );
      })}
    </ol>
  );
}

function OccurrenceDialog({ occ, onClose, onEdit }: { occ: ClientOccurrence; onClose: () => void; onEdit: () => void }) {
  const e = occ.event;
  const [pending, start] = useTransition();
  const [moveTo, setMoveTo] = useState(occ.date);
  const [mode, setMode] = useState<"view" | "move" | "delete">("view");
  const recurring = Boolean(e.recurrence);

  const done = (r: { ok: boolean; error?: string }, msg: string) => {
    if (!r.ok) return void toast.error(r.error);
    toast.success(msg);
    onClose();
  };

  return (
    <ResponsiveDialog open onOpenChange={(o) => !o && onClose()} title={`${e.icon ?? EVENT_KIND_META[e.kind].icon} ${e.title}`}>
      <div className="grid gap-4">
        <div className="grid gap-1.5 text-sm">
          <p>
            {formatDateLabel(occ.date, { weekday: "long", month: "long", day: "numeric" })}
            {occ.endDate !== occ.date && ` – ${formatDateLabel(occ.endDate, { month: "long", day: "numeric" })}`}
          </p>
          <p className="text-muted-foreground">{e.allDay ? "All day" : `${formatTimeLabel(occ.start!)} – ${formatTimeLabel(occ.end ?? occ.start!)}`}</p>
          {e.location && (
            <p className="flex items-center gap-1.5 text-muted-foreground">
              <MapPin className="size-4" /> {e.location}
            </p>
          )}
          {recurring && (
            <p className="flex items-center gap-1.5 text-muted-foreground">
              <Repeat className="size-4" /> {describeRecurrence(e.recurrence)}
            </p>
          )}
          {e.kind === "birthday" && <p className="text-muted-foreground">🎂 Don&apos;t forget to send some love.</p>}
          {e.notes && <p className="mt-2 rounded-xl bg-muted/60 p-3 whitespace-pre-wrap"><StickerText text={e.notes} /></p>}
          {e.linkedTaskId && (
            <Link href="/tasks?view=all" className="text-sm font-medium text-primary">
              View linked task →
            </Link>
          )}
        </div>

        {mode === "view" && (
          <div className="grid grid-cols-2 gap-2">
            <Button variant="secondary" onClick={onEdit}>
              <Pencil /> Edit{recurring ? " series" : ""}
            </Button>
            <Button variant="secondary" onClick={() => setMode("move")}>
              <CalendarClock /> Reschedule
            </Button>
            <Button
              variant="secondary"
              disabled={pending}
              onClick={() => start(async () => done(await duplicateEventAction(e.id), "Duplicated"))}
            >
              <Copy /> Duplicate
            </Button>
            <Button variant="destructive" onClick={() => setMode("delete")}>
              <Trash2 /> Delete
            </Button>
          </div>
        )}

        {mode === "move" && (
          <div className="grid gap-3 rounded-xl border p-3">
            <label className="grid gap-1.5 text-sm">
              <span className="font-medium">New date</span>
              <Input type="date" value={moveTo} onChange={(ev) => setMoveTo(ev.target.value)} />
            </label>
            {recurring && <p className="text-xs text-muted-foreground">Only this occurrence moves. To change the whole series, use Edit.</p>}
            <div className="flex gap-2">
              <Button variant="ghost" onClick={() => setMode("view")}>
                Back
              </Button>
              <Button
                className="flex-1"
                disabled={pending || !moveTo || moveTo === occ.date}
                onClick={() => start(async () => done(await rescheduleEventAction(e.id, moveTo, recurring ? occ.occurrenceDate : undefined), "Rescheduled"))}
              >
                Move
              </Button>
            </div>
          </div>
        )}

        {mode === "delete" && (
          <div className="grid gap-2 rounded-xl border border-destructive/30 p-3">
            <p className="text-sm">{recurring ? "Delete just this day, or the whole series?" : "Delete this event?"}</p>
            {recurring && (
              <Button variant="secondary" disabled={pending} onClick={() => start(async () => done(await deleteEventAction(e.id, occ.occurrenceDate), "Removed this occurrence"))}>
                Only {formatDateLabel(occ.date, { month: "short", day: "numeric" })}
              </Button>
            )}
            <Button variant="destructive" disabled={pending} onClick={() => start(async () => done(await deleteEventAction(e.id), "Event deleted"))}>
              {recurring ? "Entire series" : "Delete"}
            </Button>
            <Button variant="ghost" onClick={() => setMode("view")}>
              Cancel
            </Button>
          </div>
        )}
      </div>
    </ResponsiveDialog>
  );
}

function BillSuggestions({ items }: { items: Props["billSuggestions"] }) {
  const [hidden, setHidden] = useState<string[]>([]);
  const [pending, start] = useTransition();
  const shown = items.filter((i) => !hidden.includes(i.id));
  if (shown.length === 0) return null;
  return (
    <Panel>
      <PanelTitle>Suggested bill reminders</PanelTitle>
      <p className="mb-3 text-xs text-muted-foreground">From your recurring payments. Nothing is added unless you say so.</p>
      <ul className="grid gap-2">
        {shown.map((b) => (
          <li key={b.id} className="flex items-center gap-2 rounded-xl border p-2.5">
            <span aria-hidden>{b.icon ?? "🧾"}</span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{b.title}</p>
              <p className="text-xs text-muted-foreground">{formatMoney(b.amountMinor, b.currency)}</p>
            </div>
            <Button
              size="sm"
              disabled={pending}
              onClick={() =>
                start(async () => {
                  const r = await acceptBillReminderAction(b.id);
                  if (!r.ok) return void toast.error(r.error);
                  toast.success("Bill reminder added");
                  setHidden((h) => [...h, b.id]);
                })
              }
            >
              Add
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setHidden((h) => [...h, b.id])} aria-label={`Dismiss ${b.title}`}>
              ✕
            </Button>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
