"use client";

import {
  Archive,
  ArchiveRestore,
  ArrowDown,
  ArrowUp,
  CalendarClock,
  Footprints,
  GripVertical,
  MoreHorizontal,
  Pencil,
  Search,
  Timer,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useOptimistic, useState, useTransition } from "react";
import { toast } from "sonner";
import {
  addSubtasksAction,
  archiveTaskAction,
  deleteTaskAction,
  reorderTasksAction,
  rescheduleTasksAction,
  setSubtaskDoneAction,
  setTaskDoneAction,
  suggestStepsAction,
} from "@/app/actions/tasks";
import { useAppData } from "@/components/app/app-data";
import { ResponsiveDialog, useConfirm } from "@/components/app/dialogs";
import { EmptyState, NativeSelect, Panel, PanelTitle } from "@/components/app/primitives";
import { useQuickAdd } from "@/components/app/quick-add";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import type { TaskWithDetails } from "@/server/services/tasks";
import { addDays } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { FocusTimer, type FocusMode } from "./focus-timer";
import { TaskCard } from "./task-card";

const VIEWS = [
  { key: "today", label: "Today" },
  { key: "upcoming", label: "Upcoming" },
  { key: "inbox", label: "Inbox" },
  { key: "all", label: "All" },
  { key: "completed", label: "Completed" },
  { key: "archived", label: "Archived" },
] as const;

const CELEBRATIONS = ["Nice — one less thing 🌷", "Lovely work ✨", "You did that! 🌟", "Small step, real progress 🌱", "Ticked off — well done 💫"];

type Props = {
  tasks: TaskWithDetails[];
  view: string;
  filters: { q: string; sort: string; priority: string; cat: string; tag: string };
  overdueIds: string[];
};

export function TaskBoard({ tasks, view, filters, overdueIds }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const qa = useQuickAdd();
  const { categories, tags, today } = useAppData();
  const { confirm, dialog } = useConfirm();
  const [, start] = useTransition();
  const [order, setOrder] = useState(tasks);
  const [dragId, setDragId] = useState<string | null>(null);
  const [focus, setFocus] = useState<FocusMode>({ minutes: 25, label: "Focus" });
  const [stepTask, setStepTask] = useState<TaskWithDetails | null>(null);
  const [q, setQ] = useState(filters.q);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- sync local order when server data changes
  useEffect(() => setOrder(tasks), [tasks]);

  const [optimistic, applyOptimistic] = useOptimistic(order, (state, p: { id: string; patch: Partial<TaskWithDetails> }) =>
    state.map((t) => (t.id === p.id ? { ...t, ...p.patch } : t)),
  );

  const canReorder = filters.sort === "manual" && !filters.q && !["completed", "archived"].includes(view);

  function setParam(key: string, value: string) {
    const sp = new URLSearchParams(params.toString());
    if (value) sp.set(key, value);
    else sp.delete(key);
    router.replace(`${pathname}?${sp.toString()}`, { scroll: false });
  }

  function persistOrder(next: TaskWithDetails[]) {
    setOrder(next);
    start(async () => {
      const r = await reorderTasksAction(next.map((t) => t.id));
      if (!r.ok) toast.error(r.error);
    });
  }

  function move(id: string, dir: -1 | 1) {
    const i = order.findIndex((t) => t.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= order.length) return;
    const next = [...order];
    [next[i], next[j]] = [next[j], next[i]];
    persistOrder(next);
  }

  function edit(t: TaskWithDetails) {
    qa.openTask({
      id: t.id,
      title: t.title,
      description: t.description ?? "",
      dueDate: t.dueDate ?? "",
      dueTime: t.dueTime ?? "",
      priority: t.priority as "medium",
      categoryId: t.categoryId ?? "",
      tags: t.tags.join(", "),
      color: t.color,
      icon: t.icon,
      stickers: t.stickers,
      recurrence: t.recurrence ?? null,
      remindMinutesBefore: t.remindMinutesBefore,
      remindEveryMinutes: t.remindEveryMinutes,
      subtasks: t.subtasks.map((s) => ({ id: s.id, title: s.title, done: s.done })),
    });
  }

  const act = (fn: () => Promise<{ ok: boolean; error?: string }>, success?: string) =>
    start(async () => {
      const r = await fn();
      if (!r.ok) toast.error(r.error ?? "Something went wrong");
      else if (success) toast.success(success);
    });

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
      <div className="min-w-0">
        <nav className="no-scrollbar -mx-4 mb-4 flex gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:px-0" aria-label="Task views">
          {VIEWS.map((v) => (
            <Link
              key={v.key}
              href={`/tasks?view=${v.key}`}
              aria-current={view === v.key ? "page" : undefined}
              className="shrink-0 rounded-full border bg-card px-3.5 py-1.5 text-sm font-medium text-muted-foreground aria-[current=page]:border-transparent aria-[current=page]:bg-primary aria-[current=page]:text-primary-foreground"
            >
              {v.label}
            </Link>
          ))}
        </nav>

        <form
          className="mb-4 grid gap-2 sm:grid-cols-[1fr_auto_auto_auto]"
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            setParam("q", q.trim());
          }}
        >
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} onBlur={() => q !== filters.q && setParam("q", q.trim())} placeholder="Search tasks" className="pl-9" aria-label="Search tasks" />
          </div>
          <div className="grid grid-cols-3 gap-2 sm:contents">
            <NativeSelect aria-label="Sort" value={filters.sort} onChange={(e) => setParam("sort", e.target.value === "manual" ? "" : e.target.value)}>
              <option value="manual">My order</option>
              <option value="due">Due date</option>
              <option value="priority">Priority</option>
              <option value="created">Newest</option>
            </NativeSelect>
            <NativeSelect aria-label="Filter by priority" value={filters.priority} onChange={(e) => setParam("priority", e.target.value)}>
              <option value="">Priority</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </NativeSelect>
            <NativeSelect aria-label="Filter by category or tag" value={filters.cat ? `c:${filters.cat}` : filters.tag ? `t:${filters.tag}` : ""} onChange={(e) => {
              const v = e.target.value;
              const sp = new URLSearchParams(params.toString());
              sp.delete("cat");
              sp.delete("tag");
              if (v.startsWith("c:")) sp.set("cat", v.slice(2));
              if (v.startsWith("t:")) sp.set("tag", v.slice(2));
              router.replace(`${pathname}?${sp.toString()}`, { scroll: false });
            }}>
              <option value="">Category</option>
              {categories.filter((c) => c.kind === "task").map((c) => (
                <option key={c.id} value={`c:${c.id}`}>{c.icon} {c.name}</option>
              ))}
              {tags.length > 0 && <option disabled>──────</option>}
              {tags.map((t) => (
                <option key={t} value={`t:${t}`}>#{t}</option>
              ))}
            </NativeSelect>
          </div>
        </form>

        {view === "today" && overdueIds.length > 0 && (
          <div className="mb-4 flex flex-wrap items-center gap-3 rounded-2xl border border-dashed bg-card px-4 py-3">
            <p className="flex-1 text-sm">
              {overdueIds.length} task{overdueIds.length === 1 ? "" : "s"} carried over from earlier. No pressure — want to give {overdueIds.length === 1 ? "it" : "them"} a fresh date?
            </p>
            <div className="flex gap-2">
              <Button size="sm" variant="secondary" onClick={() => act(() => rescheduleTasksAction(overdueIds, today), "Moved to today")}>
                Today
              </Button>
              <Button size="sm" variant="secondary" onClick={() => act(() => rescheduleTasksAction(overdueIds, addDays(today, 1)), "Moved to tomorrow — rest easy")}>
                Tomorrow
              </Button>
            </div>
          </div>
        )}

        {optimistic.length === 0 ? (
          <EmptyState
            sticker={view === "completed" ? "star" : view === "archived" ? "envelope" : "plant"}
            title={
              filters.q ? "No tasks match your search" : view === "completed" ? "Completed tasks will gather here" : view === "archived" ? "Nothing archived" : "All clear"
            }
            action={!["completed", "archived"].includes(view) && <Button onClick={() => qa.openTask(view === "today" ? { dueDate: today } : {})}>Add a task</Button>}
          >
            {view === "today" && !filters.q ? "Nothing due today. Add something small, or simply enjoy it." : undefined}
          </EmptyState>
        ) : (
          <ul className="grid gap-3" aria-label="Tasks">
            {optimistic.map((t, idx) => (
              <li
                key={t.id}
                draggable={canReorder}
                onDragStart={(e) => {
                  setDragId(t.id);
                  e.dataTransfer.effectAllowed = "move";
                }}
                onDragOver={(e) => {
                  if (!dragId || dragId === t.id) return;
                  e.preventDefault();
                  const from = order.findIndex((x) => x.id === dragId);
                  const to = order.findIndex((x) => x.id === t.id);
                  if (from < 0 || to < 0) return;
                  const next = [...order];
                  const [m] = next.splice(from, 1);
                  next.splice(to, 0, m);
                  setOrder(next);
                }}
                onDragEnd={() => {
                  if (dragId) persistOrder(order);
                  setDragId(null);
                }}
                className={cn("animate-rise", dragId === t.id && "opacity-50")}
                style={{ animationDelay: `${Math.min(idx, 8) * 25}ms` }}
              >
                <TaskCard
                  task={t}
                  dragHandle={
                    canReorder ? (
                      <span className="hidden cursor-grab self-center text-muted-foreground/60 sm:block" aria-hidden>
                        <GripVertical className="size-4" />
                      </span>
                    ) : undefined
                  }
                  onOpen={() => edit(t)}
                  onToggle={(done) =>
                    start(async () => {
                      applyOptimistic({ id: t.id, patch: { status: done ? "done" : "open" } });
                      const r = await setTaskDoneAction(t.id, done);
                      if (!r.ok) return void toast.error(r.error);
                      if (done) toast.success(CELEBRATIONS[Math.floor(Math.random() * CELEBRATIONS.length)] + (r.data.nextId ? " Next one is scheduled." : ""));
                    })
                  }
                  actions={
                    <DropdownMenu>
                      <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" className="-mr-1 shrink-0" aria-label={`Actions for ${t.title}`} />}>
                        <MoreHorizontal />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-52">
                        <DropdownMenuItem onClick={() => edit(t)}>
                          <Pencil /> Edit
                        </DropdownMenuItem>
                        {t.status === "open" && (
                          <>
                            <DropdownMenuItem onClick={() => setFocus({ minutes: 5, label: "Just 5 minutes", taskTitle: t.title })}>
                              <Timer /> Just 5 minutes
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => setStepTask(t)}>
                              <Footprints /> One small step
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => act(() => rescheduleTasksAction([t.id], addDays(today, 1)), "Moved to tomorrow")}>
                              <CalendarClock /> Move to tomorrow
                            </DropdownMenuItem>
                          </>
                        )}
                        {canReorder && (
                          <>
                            <DropdownMenuItem disabled={idx === 0} onClick={() => move(t.id, -1)}>
                              <ArrowUp /> Move up
                            </DropdownMenuItem>
                            <DropdownMenuItem disabled={idx === optimistic.length - 1} onClick={() => move(t.id, 1)}>
                              <ArrowDown /> Move down
                            </DropdownMenuItem>
                          </>
                        )}
                        <DropdownMenuSeparator />
                        {t.archivedAt ? (
                          <DropdownMenuItem onClick={() => act(() => archiveTaskAction(t.id, false), "Restored")}>
                            <ArchiveRestore /> Restore
                          </DropdownMenuItem>
                        ) : (
                          <DropdownMenuItem onClick={() => act(() => archiveTaskAction(t.id, true), "Archived")}>
                            <Archive /> Archive
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuItem
                          variant="destructive"
                          onClick={() =>
                            confirm({
                              title: "Delete this task?",
                              description: `“${t.title}” and its checklist will be removed for good. You could archive it instead.`,
                              onConfirm: async () => {
                                const r = await deleteTaskAction(t.id);
                                if (!r.ok) toast.error(r.error);
                                else toast.success("Task deleted");
                              },
                            })
                          }
                        >
                          <Trash2 /> Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  }
                />
                {t.subtasks.length > 0 && t.status === "open" && (
                  <ul className="mt-1.5 ml-12 grid gap-1">
                    {t.subtasks.map((s) => (
                      <li key={s.id}>
                        <label className="flex min-h-8 items-center gap-2 text-sm">
                          <input
                            type="checkbox"
                            className="size-4 accent-[var(--primary)]"
                            defaultChecked={s.done}
                            onChange={(e) => act(() => setSubtaskDoneAction(s.id, e.target.checked))}
                          />
                          <span className={cn(s.done && "text-muted-foreground line-through")}>{s.title}</span>
                        </label>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        )}
        {canReorder && optimistic.length > 1 && (
          <p className="mt-3 text-xs text-muted-foreground">Tip: drag tasks to reorder on desktop, or use “Move up/down” in each task&apos;s menu.</p>
        )}
      </div>

      <aside className="grid content-start gap-5">
        <Panel>
          <PanelTitle>Focus timer</PanelTitle>
          <FocusTimer mode={focus} onModeChange={setFocus} />
        </Panel>
      </aside>

      {stepTask && <SmallStepDialog task={stepTask} onClose={() => setStepTask(null)} />}
      {dialog}
    </div>
  );
}

function SmallStepDialog({ task, onClose }: { task: TaskWithDetails; onClose: () => void }) {
  const [steps, setSteps] = useState<string[] | null>(null);
  const [source, setSource] = useState<"ai" | "fallback">("fallback");
  const [pending, start] = useTransition();

  useEffect(() => {
    let alive = true;
    suggestStepsAction(task.title).then((r) => {
      if (!alive) return;
      if (r.ok) {
        setSteps(r.data.steps);
        setSource(r.data.source);
      } else setSteps([]);
    });
    return () => {
      alive = false;
    };
  }, [task.title]);

  return (
    <ResponsiveDialog open onOpenChange={(o) => !o && onClose()} title="One small step" description="Big tasks feel lighter in tiny pieces. Edit these, then add them as a checklist.">
      {steps === null ? (
        <div className="grid gap-2 py-2" aria-busy>
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-10 animate-pulse rounded-xl bg-muted" />
          ))}
        </div>
      ) : (
        <div className="grid gap-3">
          <ol className="grid gap-2">
            {steps.map((s, i) => (
              <li key={i} className="flex items-center gap-2">
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-accent text-xs font-semibold text-accent-foreground">{i + 1}</span>
                <Input value={s} aria-label={`Step ${i + 1}`} onChange={(e) => setSteps(steps.map((x, j) => (j === i ? e.target.value : x)))} />
                <Button variant="ghost" size="icon-sm" aria-label="Remove step" onClick={() => setSteps(steps.filter((_, j) => j !== i))}>
                  <Trash2 />
                </Button>
              </li>
            ))}
          </ol>
          <p className="text-xs text-muted-foreground">{source === "ai" ? "Suggested by your AI companion — tweak freely." : "A gentle starter template — tweak freely."}</p>
          <div className="flex gap-2">
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button
              className="flex-1"
              disabled={pending || steps.filter((s) => s.trim()).length === 0}
              onClick={() =>
                start(async () => {
                  const r = await addSubtasksAction(task.id, steps.filter((s) => s.trim()));
                  if (!r.ok) return void toast.error(r.error);
                  toast.success("Steps added — start with the first one 🌱");
                  onClose();
                })
              }
            >
              Add as checklist
            </Button>
          </div>
        </div>
      )}
    </ResponsiveDialog>
  );
}
