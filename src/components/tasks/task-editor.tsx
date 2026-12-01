"use client";

import { Plus, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { createTaskAction, updateTaskAction } from "@/app/actions/tasks";
import { useAppData } from "@/components/app/app-data";
import { ResponsiveDialog } from "@/components/app/dialogs";
import { Field, NativeSelect } from "@/components/app/primitives";
import { ColorPicker, EmojiPicker, StickerPicker } from "@/components/stickers/pickers";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StickerTextarea } from "@/components/stickers/inline-stickers";
import type { Recurrence, StickerPlacement } from "@/db/schema";
import { addDays } from "@/lib/dates";
import { TaskCard } from "./task-card";

export type TaskDraft = {
  id?: string;
  title: string;
  description: string;
  dueDate: string;
  dueTime: string;
  priority: "low" | "medium" | "high";
  categoryId: string;
  tags: string;
  color: string | null;
  icon: string | null;
  stickers: StickerPlacement[];
  recurrence: Recurrence | null;
  remindMinutesBefore: number | null;
  remindEveryMinutes: number | null;
  subtasks: Array<{ id?: string; title: string; done: boolean }>;
};

export function emptyTaskDraft(partial: Partial<TaskDraft> = {}): TaskDraft {
  return {
    title: "",
    description: "",
    dueDate: "",
    dueTime: "",
    priority: "medium",
    categoryId: "",
    tags: "",
    color: null,
    icon: null,
    stickers: [],
    recurrence: null,
    remindMinutesBefore: null,
    remindEveryMinutes: null,
    subtasks: [],
    ...partial,
  };
}

const REMINDER_OPTIONS = [
  { v: "", l: "No reminder" },
  { v: "0", l: "At due time" },
  { v: "10", l: "10 minutes before" },
  { v: "30", l: "30 minutes before" },
  { v: "60", l: "1 hour before" },
  { v: "120", l: "2 hours before" },
  { v: "180", l: "3 hours before" },
  { v: "1440", l: "1 day before" },
];

const REPEAT_REMINDER_OPTIONS = [
  { v: "", l: "Just once" },
  { v: "30", l: "Every 30 minutes until done" },
  { v: "60", l: "Every hour until done" },
  { v: "120", l: "Every 2 hours until done" },
  { v: "180", l: "Every 3 hours until done" },
  { v: "240", l: "Every 4 hours until done" },
];

export function TaskEditor({
  open,
  onOpenChange,
  initial,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  initial: TaskDraft;
}) {
  const { categories, today } = useAppData();
  const [d, setD] = useState<TaskDraft>(initial);
  const [newSub, setNewSub] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [showMore, setShowMore] = useState(Boolean(initial.id));
  const taskCats = categories.filter((c) => c.kind === "task");
  const set = <K extends keyof TaskDraft>(k: K, v: TaskDraft[K]) => setD((x) => ({ ...x, [k]: v }));

  function save(e: React.FormEvent) {
    e.preventDefault();
    if (!d.title.trim()) return setError("Give your task a name");
    setError(null);
    const payload = {
      title: d.title,
      description: d.description,
      dueDate: d.dueDate || null,
      dueTime: d.dueDate ? d.dueTime || null : null,
      priority: d.priority,
      categoryId: d.categoryId || null,
      tags: d.tags.split(/[,#]/).map((t) => t.trim()).filter(Boolean),
      color: d.color,
      icon: d.icon,
      stickers: d.stickers,
      recurrence: d.dueDate ? d.recurrence : null,
      remindMinutesBefore: d.dueDate ? d.remindMinutesBefore : null,
      remindEveryMinutes: d.dueDate ? d.remindEveryMinutes : null,
      subtasks: d.subtasks,
    };
    start(async () => {
      const r = d.id ? await updateTaskAction(d.id, payload) : await createTaskAction(payload);
      if (!r.ok) return setError(r.error);
      toast.success(d.id ? "Task updated" : "Task added 🌷");
      onOpenChange(false);
    });
  }

  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange} title={d.id ? "Edit task" : "New task"}>
      <form onSubmit={save} className="grid gap-4">
        <div className="rounded-2xl bg-muted/50 p-3 pt-4" aria-label="Preview">
          <p className="mb-2 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">Preview</p>
          <TaskCard
            task={{
              ...d,
              tags: d.tags.split(/[,#]/).map((t) => t.trim()).filter(Boolean),
              status: "open",
              categoryId: d.categoryId || null,
              dueDate: d.dueDate || null,
            }}
          />
        </div>

        <Field label="Task" htmlFor="task-title" error={error}>
          <Input id="task-title" autoFocus value={d.title} onChange={(e) => set("title", e.target.value)} placeholder="e.g. Read chapter 3" maxLength={200} />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Due date" htmlFor="task-date">
            <Input id="task-date" type="date" value={d.dueDate} onChange={(e) => set("dueDate", e.target.value)} />
          </Field>
          <Field label="Time" htmlFor="task-time">
            <Input id="task-time" type="time" value={d.dueTime} disabled={!d.dueDate} onChange={(e) => set("dueTime", e.target.value)} />
          </Field>
        </div>
        <div className="-mt-2 flex flex-wrap gap-1.5">
          {[
            ["Today", today],
            ["Tomorrow", addDays(today, 1)],
            ["Next week", addDays(today, 7)],
            ["No date", ""],
          ].map(([l, v]) => (
            <button key={l} type="button" onClick={() => set("dueDate", v)} className="rounded-full border px-2.5 py-1 text-xs hover:bg-muted aria-pressed:bg-accent" aria-pressed={d.dueDate === v}>
              {l}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Priority" htmlFor="task-priority">
            <NativeSelect id="task-priority" value={d.priority} onChange={(e) => set("priority", e.target.value as TaskDraft["priority"])}>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </NativeSelect>
          </Field>
          <Field label="Category" htmlFor="task-cat">
            <NativeSelect id="task-cat" value={d.categoryId} onChange={(e) => set("categoryId", e.target.value)}>
              <option value="">None</option>
              {taskCats.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.icon} {c.name}
                </option>
              ))}
            </NativeSelect>
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Icon">
            <EmojiPicker value={d.icon} onChange={(v) => set("icon", v)} />
          </Field>
          <Field label="Tags" htmlFor="task-tags" hint="Comma separated">
            <Input id="task-tags" value={d.tags} onChange={(e) => set("tags", e.target.value)} placeholder="study, reading" />
          </Field>
        </div>

        <Field label="Color">
          <ColorPicker value={d.color} onChange={(v) => set("color", v)} />
        </Field>

        <Field label="Stickers">
          <StickerPicker value={d.stickers} onChange={(v) => set("stickers", v)} />
        </Field>

        {!showMore ? (
          <Button type="button" variant="ghost" className="justify-start" onClick={() => setShowMore(true)}>
            <Plus /> Notes, checklist, repeat & reminder
          </Button>
        ) : (
          <>
            <Field label="Notes" htmlFor="task-desc">
              <StickerTextarea id="task-desc" value={d.description} onChange={(v) => set("description", v)} maxLength={4000} placeholder="Plans, details, little stickers…" />
            </Field>

            <Field label="Checklist">
              <ul className="grid gap-1.5">
                {d.subtasks.map((s, i) => (
                  <li key={s.id ?? i} className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={s.done}
                      aria-label={`Done: ${s.title}`}
                      className="size-4 accent-[var(--primary)]"
                      onChange={(e) => set("subtasks", d.subtasks.map((x, j) => (j === i ? { ...x, done: e.target.checked } : x)))}
                    />
                    <Input
                      value={s.title}
                      aria-label="Checklist item"
                      className="h-9"
                      onChange={(e) => set("subtasks", d.subtasks.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))}
                    />
                    <Button type="button" size="icon-sm" variant="ghost" aria-label="Remove item" onClick={() => set("subtasks", d.subtasks.filter((_, j) => j !== i))}>
                      <Trash2 />
                    </Button>
                  </li>
                ))}
              </ul>
              <div className="flex gap-2">
                <Input
                  value={newSub}
                  placeholder="Add a step"
                  aria-label="New checklist item"
                  className="h-9"
                  onChange={(e) => setNewSub(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      if (newSub.trim()) {
                        set("subtasks", [...d.subtasks, { title: newSub.trim(), done: false }]);
                        setNewSub("");
                      }
                    }
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-9"
                  onClick={() => {
                    if (!newSub.trim()) return;
                    set("subtasks", [...d.subtasks, { title: newSub.trim(), done: false }]);
                    setNewSub("");
                  }}
                >
                  Add
                </Button>
              </div>
            </Field>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Repeat" htmlFor="task-repeat" hint={!d.dueDate ? "Needs a due date" : undefined}>
                <NativeSelect
                  id="task-repeat"
                  disabled={!d.dueDate}
                  value={d.recurrence ? `${d.recurrence.freq}:${d.recurrence.interval}` : ""}
                  onChange={(e) => {
                    const [freq, interval] = e.target.value.split(":");
                    set("recurrence", e.target.value ? { freq: freq as Recurrence["freq"], interval: Number(interval) } : null);
                  }}
                >
                  <option value="">Doesn&apos;t repeat</option>
                  <option value="daily:1">Every day</option>
                  <option value="weekly:1">Every week</option>
                  <option value="weekly:2">Every 2 weeks</option>
                  <option value="monthly:1">Every month</option>
                  <option value="yearly:1">Every year</option>
                </NativeSelect>
              </Field>
              <Field label="Reminder" htmlFor="task-remind">
                <NativeSelect
                  id="task-remind"
                  disabled={!d.dueDate}
                  value={d.remindMinutesBefore === null ? "" : String(d.remindMinutesBefore)}
                  onChange={(e) => set("remindMinutesBefore", e.target.value === "" ? null : Number(e.target.value))}
                >
                  {REMINDER_OPTIONS.map((o) => (
                    <option key={o.v} value={o.v}>
                      {o.l}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
              <Field
                label="Keep reminding me"
                htmlFor="task-remind-every"
                className="col-span-2"
                hint={d.dueDate ? "Repeats until you tick it off, only during your active hours (Settings → Notifications)." : "Needs a due date"}
              >
                <NativeSelect
                  id="task-remind-every"
                  disabled={!d.dueDate}
                  value={d.remindEveryMinutes === null ? "" : String(d.remindEveryMinutes)}
                  onChange={(e) => set("remindEveryMinutes", e.target.value === "" ? null : Number(e.target.value))}
                >
                  {REPEAT_REMINDER_OPTIONS.map((o) => (
                    <option key={o.v} value={o.v}>
                      {o.l}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
            </div>
          </>
        )}

        <div className="sticky bottom-0 -mx-5 flex gap-2 border-t bg-popover/95 px-5 pt-3 pb-1 backdrop-blur">
          <Button type="button" variant="ghost" onClick={() => onOpenChange(false)} className="flex-1 sm:flex-none">
            Cancel
          </Button>
          <Button type="submit" disabled={pending} className="flex-1">
            {pending ? "Saving…" : d.id ? "Save changes" : "Add task"}
          </Button>
        </div>
      </form>
    </ResponsiveDialog>
  );
}
