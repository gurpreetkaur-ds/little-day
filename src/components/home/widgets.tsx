"use client";

import { ChevronLeft, ChevronRight, Minus, Plus } from "lucide-react";
import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import { toast } from "sonner";
import { saveMoodAction, setWaterAction } from "@/app/actions/selfcare";
import { setTaskDoneAction } from "@/app/actions/tasks";
import { useAppData } from "@/components/app/app-data";
import { EmptyState } from "@/components/app/primitives";
import { useQuickAdd } from "@/components/app/quick-add";
import { TaskCard, type TaskCardData } from "@/components/tasks/task-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { addDays, daysInMonth, formatDateLabel, shiftMonth, weekday } from "@/lib/dates";
import { evaluate } from "@/lib/calculator";
import { cn } from "@/lib/utils";

export const MOODS = [
  { v: 1, emoji: "🌧️", label: "Rough" },
  { v: 2, emoji: "☁️", label: "Low" },
  { v: 3, emoji: "🌤️", label: "Okay" },
  { v: 4, emoji: "☀️", label: "Good" },
  { v: 5, emoji: "🌈", label: "Great" },
];

const CELEBRATIONS = ["Nice — one less thing 🌷", "Lovely work ✨", "You did that! 🌟", "Small step, real progress 🌱", "Ticked off — well done 💫"];

/* ---------------- Today's tasks ---------------- */

export function TodayTasks({ tasks }: { tasks: Array<TaskCardData & { id: string }> }) {
  const qa = useQuickAdd();
  const [optimistic, setDone] = useOptimistic(tasks, (state, { id, done }: { id: string; done: boolean }) =>
    state.map((t) => (t.id === id ? { ...t, status: done ? "done" : "open" } : t)),
  );
  const [, start] = useTransition();

  if (tasks.length === 0) {
    return (
      <EmptyState sticker="tea" title="Nothing due today" action={<Button size="sm" variant="secondary" onClick={() => qa.openTask()}>Add a small task</Button>}>
        A clear list is a good list. Enjoy the space.
      </EmptyState>
    );
  }
  return (
    <ul className="grid gap-2.5">
      {optimistic.map((t) => (
        <li key={t.id}>
          <TaskCard
            task={t}
            onToggle={(done) =>
              start(async () => {
                setDone({ id: t.id, done });
                const r = await setTaskDoneAction(t.id, done);
                if (!r.ok) toast.error(r.error);
                else if (done) toast.success(CELEBRATIONS[Math.floor(Math.random() * CELEBRATIONS.length)]);
              })
            }
            onOpen={() =>
              qa.openTask({
                id: t.id,
                title: t.title,
                description: t.description ?? "",
                dueDate: t.dueDate ?? "",
                dueTime: t.dueTime ?? "",
                priority: t.priority as "low",
                categoryId: t.categoryId ?? "",
                tags: (t.tags ?? []).join(", "),
                color: t.color ?? null,
                icon: t.icon ?? null,
                stickers: t.stickers ?? [],
                recurrence: t.recurrence ?? null,
                remindMinutesBefore: t.remindMinutesBefore ?? null,
                remindEveryMinutes: t.remindEveryMinutes ?? null,
                subtasks: (t.subtasks ?? []).map((s) => ({ id: s.id, title: s.title, done: s.done })),
              })
            }
          />
        </li>
      ))}
    </ul>
  );
}

/* ---------------- Water ---------------- */

export function WaterTracker({ initial, goal }: { initial: number; goal: number }) {
  const [glasses, setGlasses] = useState(initial);
  const [, start] = useTransition();
  const update = (n: number) => {
    const next = Math.max(0, Math.min(30, n));
    setGlasses(next);
    start(async () => {
      const r = await setWaterAction(next);
      if (!r.ok) toast.error(r.error);
      else if (next === goal) toast.success("Water goal reached 💧 Your body says thank you.");
    });
  };
  return (
    <div>
      <div className="flex items-center gap-1.5" aria-hidden>
        {Array.from({ length: Math.max(goal, glasses) }).map((_, i) => (
          <span
            key={i}
            className={cn(
              "h-7 flex-1 rounded-b-lg rounded-t-sm border-2 transition-colors",
              i < glasses ? "border-[oklch(0.7_0.08_235)] bg-[oklch(0.82_0.07_235)]" : "border-border bg-transparent",
            )}
          />
        ))}
      </div>
      <div className="mt-3 flex items-center justify-between">
        <p className="text-sm" aria-live="polite">
          <span className="tabular font-semibold">{glasses}</span> <span className="text-muted-foreground">of {goal} glasses</span>
        </p>
        <div className="flex gap-1.5">
          <Button variant="outline" size="icon-sm" aria-label="Remove a glass" onClick={() => update(glasses - 1)} disabled={glasses === 0}>
            <Minus />
          </Button>
          <Button size="icon-sm" aria-label="Add a glass of water" onClick={() => update(glasses + 1)}>
            <Plus />
          </Button>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Mood check-in ---------------- */

export function MoodCheckin({ initial }: { initial: { mood: number; energy: number | null } | null }) {
  const [mood, setMood] = useState(initial?.mood ?? 0);
  const [energy, setEnergy] = useState(initial?.energy ?? 0);
  const [, start] = useTransition();
  const save = (m: number, e: number) =>
    start(async () => {
      const r = await saveMoodAction({ mood: m, energy: e || null });
      if (!r.ok) toast.error(r.error);
    });
  return (
    <div className="grid gap-3">
      <div className="flex justify-between gap-1" role="radiogroup" aria-label="How are you feeling?">
        {MOODS.map((m) => (
          <button
            key={m.v}
            type="button"
            role="radio"
            aria-checked={mood === m.v}
            aria-label={m.label}
            onClick={() => {
              setMood(m.v);
              save(m.v, energy);
            }}
            className={cn(
              "flex flex-1 flex-col items-center gap-0.5 rounded-xl py-2 text-2xl transition active:scale-90",
              mood === m.v ? "bg-accent" : "hover:bg-muted",
            )}
          >
            {m.emoji}
            <span className="text-[10px] font-medium text-muted-foreground">{m.label}</span>
          </button>
        ))}
      </div>
      {mood > 0 && (
        <div className="flex items-center gap-2 text-sm">
          <span className="text-muted-foreground">Energy</span>
          <div className="flex gap-1" role="radiogroup" aria-label="Energy level">
            {[1, 2, 3, 4, 5].map((e) => (
              <button
                key={e}
                type="button"
                role="radio"
                aria-checked={energy === e}
                aria-label={`Energy ${e} of 5`}
                onClick={() => {
                  setEnergy(e);
                  save(mood, e);
                }}
                className={cn("size-7 rounded-full border text-xs", energy >= e ? "border-primary bg-primary/15" : "")}
              >
                {e}
              </button>
            ))}
          </div>
          {mood <= 2 && (
            <Link href="/companion" className="ml-auto text-xs font-medium text-primary underline-offset-4 hover:underline">
              Talk it through →
            </Link>
          )}
        </div>
      )}
    </div>
  );
}

/* ---------------- Mini calendar ---------------- */

export function MiniCalendar({ month: initialMonth, marked }: { month: string; marked: string[] }) {
  const { today, prefs } = useAppData();
  const [month, setMonth] = useState(initialMonth);
  const [y, m] = month.split("-").map(Number);
  const first = `${month}-01`;
  const lead = (weekday(first) - prefs.weekStartsOn + 7) % 7;
  const total = daysInMonth(y, m);
  const markedSet = new Set(marked);
  const labels = Array.from({ length: 7 }, (_, i) => formatDateLabel(addDays("2023-01-01", (prefs.weekStartsOn + i) % 7), { weekday: "narrow" }));
  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <p className="text-sm font-medium">{formatDateLabel(first, { month: "long", year: "numeric" })}</p>
        <div className="flex">
          <Button variant="ghost" size="icon-sm" aria-label="Previous month" onClick={() => setMonth(shiftMonth(month, -1))}>
            <ChevronLeft />
          </Button>
          <Button variant="ghost" size="icon-sm" aria-label="Next month" onClick={() => setMonth(shiftMonth(month, 1))}>
            <ChevronRight />
          </Button>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-y-1 text-center text-xs">
        {labels.map((l, i) => (
          <span key={i} className="pb-1 font-medium text-muted-foreground" aria-hidden>
            {l}
          </span>
        ))}
        {Array.from({ length: lead }).map((_, i) => (
          <span key={`l${i}`} />
        ))}
        {Array.from({ length: total }).map((_, i) => {
          const day = `${month}-${String(i + 1).padStart(2, "0")}`;
          return (
            <Link
              key={day}
              href={`/calendar?view=day&date=${day}`}
              className={cn(
                "relative mx-auto grid size-8 place-items-center rounded-full tabular hover:bg-muted",
                day === today && "bg-primary font-semibold text-primary-foreground hover:bg-primary",
              )}
              aria-label={`${formatDateLabel(day, { weekday: "long", month: "long", day: "numeric" })}${markedSet.has(day) ? ", has plans" : ""}`}
            >
              {i + 1}
              {markedSet.has(day) && day !== today && <span className="absolute bottom-0.5 size-1 rounded-full bg-primary" aria-hidden />}
            </Link>
          );
        })}
      </div>
    </div>
  );
}

/* ---------------- Quick actions & calc ---------------- */

export function QuickActions() {
  const qa = useQuickAdd();
  const items = [
    { label: "Task", emoji: "✅", on: () => qa.openTask() },
    { label: "Event", emoji: "📅", on: () => qa.openEvent() },
    { label: "Expense", emoji: "🧾", on: () => qa.openTransaction({ type: "expense" }) },
    { label: "Note", emoji: "📝", on: () => qa.openJournal({ kind: "note" }) },
  ];
  return (
    <div className="grid grid-cols-4 gap-2">
      {items.map((i) => (
        <button
          key={i.label}
          type="button"
          onClick={i.on}
          className="flex flex-col items-center gap-1 rounded-2xl border bg-card py-3 text-xs font-medium shadow-soft transition hover:bg-muted active:scale-95"
        >
          <span className="text-xl" aria-hidden>
            {i.emoji}
          </span>
          <span>
            <span className="sr-only">Add </span>
            {i.label}
          </span>
        </button>
      ))}
    </div>
  );
}

export function QuickCalc() {
  const [expr, setExpr] = useState("");
  const qa = useQuickAdd();
  const r = expr ? evaluate(expr) : null;
  return (
    <div className="grid gap-2">
      <Input value={expr} onChange={(e) => setExpr(e.target.value)} placeholder="e.g. 24.90 × 3 − 10%" aria-label="Quick calculation" inputMode="decimal" className="font-mono" />
      <div className="flex items-center justify-between text-sm">
        <span className={cn("tabular font-semibold", r && !r.ok && "font-normal text-muted-foreground")}>{r ? (r.ok ? `= ${r.value}` : r.error) : " "}</span>
        {r?.ok && Number(r.value) > 0 && (
          <Button size="sm" variant="ghost" onClick={() => qa.openTransaction({ type: "expense", amount: r.value })}>
            Add as expense
          </Button>
        )}
      </div>
    </div>
  );
}

export function WeekBars({ week }: { week: Array<{ day: string; completed: number }> }) {
  const { today } = useAppData();
  const max = Math.max(1, ...week.map((w) => w.completed));
  return (
    <div className="flex h-28 items-end gap-2" role="img" aria-label={`Tasks completed this week: ${week.map((w) => `${formatDateLabel(w.day, { weekday: "short" })} ${w.completed}`).join(", ")}`}>
      {week.map((w) => (
        <div key={w.day} className="flex flex-1 flex-col items-center gap-1">
          <span className="tabular text-[10px] text-muted-foreground">{w.completed || ""}</span>
          <div
            className={cn("w-full rounded-t-lg rounded-b-sm", w.day === today ? "bg-primary" : "bg-primary/30", w.day > today && "bg-muted")}
            style={{ height: `${Math.max(6, (w.completed / max) * 72)}px` }}
          />
          <span className={cn("text-[11px] text-muted-foreground", w.day === today && "font-semibold text-foreground")}>
            {formatDateLabel(w.day, { weekday: "narrow" })}
          </span>
        </div>
      ))}
    </div>
  );
}
