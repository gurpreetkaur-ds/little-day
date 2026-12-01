"use client";

import { Bell, BellRing, CalendarDays, Flag, ListChecks, Repeat } from "lucide-react";
import { useState } from "react";
import type { StickerPlacement, Recurrence } from "@/db/schema";
import { formatTimeLabel, relativeDayLabel } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { StickerText } from "@/components/stickers/inline-stickers";
import { StickerLayer } from "@/components/stickers/sticker-layer";
import { useAppData } from "@/components/app/app-data";

export type TaskCardData = {
  title: string;
  description?: string | null;
  dueDate?: string | null;
  dueTime?: string | null;
  priority: string;
  color?: string | null;
  icon?: string | null;
  stickers?: StickerPlacement[];
  tags?: string[];
  subtasks?: Array<{ id?: string; title: string; done: boolean }>;
  status?: string;
  categoryId?: string | null;
  recurrence?: Recurrence | null;
  remindMinutesBefore?: number | null;
  remindEveryMinutes?: number | null;
};

const PRIORITY: Record<string, { label: string; className: string }> = {
  high: { label: "High", className: "text-destructive" },
  medium: { label: "Medium", className: "text-warning" },
  low: { label: "Low", className: "text-muted-foreground" },
};

/** The checkbox with a little celebratory burst. */
export function TaskCheck({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  const [burst, setBurst] = useState(0);
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation();
        if (!checked) setBurst((b) => b + 1);
        onChange(!checked);
      }}
      className="relative grid size-11 shrink-0 place-items-center rounded-full -m-2"
    >
      <span
        key={checked ? `on-${burst}` : "off"}
        className={cn(
          "grid size-6 place-items-center rounded-full border-2 transition-colors",
          checked ? "animate-check border-primary bg-primary text-primary-foreground" : "border-[var(--tone,var(--border))] bg-card hover:border-primary",
        )}
      >
        {checked && (
          <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden>
            <path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </span>
      {checked && burst > 0 && (
        <span key={`b-${burst}`} aria-hidden>
          {["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)", "var(--chart-1)"].map((c, i) => (
            <span key={i} className="burst-dot" style={{ background: c, ["--r" as string]: `${i * 60}deg` }} />
          ))}
        </span>
      )}
    </button>
  );
}

export function TaskCard({
  task,
  onToggle,
  onOpen,
  actions,
  dragHandle,
  className,
}: {
  task: TaskCardData;
  onToggle?: (done: boolean) => void;
  onOpen?: () => void;
  actions?: React.ReactNode;
  dragHandle?: React.ReactNode;
  className?: string;
}) {
  const { today, categories } = useAppData();
  const done = task.status === "done";
  const overdue = !done && task.dueDate && task.dueDate < today;
  const cat = task.categoryId ? categories.find((c) => c.id === task.categoryId) : null;
  const subs = task.subtasks ?? [];
  const subsDone = subs.filter((s) => s.done).length;
  const pr = PRIORITY[task.priority] ?? PRIORITY.medium;

  return (
    <div
      data-tone={task.color ?? cat?.color ?? "stone"}
      className={cn(
        "group relative flex items-start gap-3 rounded-2xl border bg-card p-3.5 pr-3 shadow-soft transition",
        "before:absolute before:inset-y-3 before:left-0 before:w-1 before:rounded-r-full before:bg-[var(--tone)]",
        done && "opacity-70",
        className,
      )}
    >
      <StickerLayer stickers={task.stickers} />
      {dragHandle}
      <div className="pt-0.5 pl-1">
        <TaskCheck checked={done} onChange={(v) => onToggle?.(v)} label={done ? `Mark “${task.title}” as not done` : `Complete “${task.title}”`} />
      </div>
      <button type="button" onClick={onOpen} className="min-w-0 flex-1 text-left outline-none" disabled={!onOpen}>
        <p className={cn("flex items-center gap-1.5 font-medium leading-snug break-words", done && "done-strike text-muted-foreground")}>
          {task.icon && <span className="text-base leading-none">{task.icon}</span>}
          <span className="min-w-0">{task.title || "Untitled task"}</span>
        </p>
        {task.description && <p className="mt-0.5 line-clamp-2 text-sm text-muted-foreground"><StickerText text={task.description} size={18} /></p>}
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          {task.dueDate && (
            <span className={cn("inline-flex items-center gap-1", overdue && "font-medium text-[var(--tone-ink)]")}>
              <CalendarDays className="size-3.5" aria-hidden />
              {relativeDayLabel(task.dueDate, today)}
              {task.dueTime && ` · ${formatTimeLabel(task.dueTime)}`}
            </span>
          )}
          {task.priority !== "medium" && (
            <span className={cn("inline-flex items-center gap-1", pr.className)}>
              <Flag className="size-3.5" aria-hidden /> {pr.label}
            </span>
          )}
          {subs.length > 0 && (
            <span className="inline-flex items-center gap-1">
              <ListChecks className="size-3.5" aria-hidden /> {subsDone}/{subs.length}
            </span>
          )}
          {task.recurrence && <Repeat className="size-3.5" aria-label="Repeats" />}
          {task.remindEveryMinutes ? (
            <BellRing className="size-3.5" aria-label={`Reminds every ${task.remindEveryMinutes >= 60 ? `${task.remindEveryMinutes / 60} h` : `${task.remindEveryMinutes} min`} until done`} />
          ) : (
            task.remindMinutesBefore !== null && task.remindMinutesBefore !== undefined && <Bell className="size-3.5" aria-label="Has reminder" />
          )}
          {cat && (
            <span data-tone={cat.color} className="rounded-full bg-[var(--tone-soft)] px-2 py-0.5 text-[var(--tone-ink)]">
              {cat.icon} {cat.name}
            </span>
          )}
          {task.tags?.map((t) => (
            <span key={t} className="text-muted-foreground">
              #{t}
            </span>
          ))}
        </div>
      </button>
      {actions}
    </div>
  );
}
