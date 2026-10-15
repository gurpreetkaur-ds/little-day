import { PageHeader, StatTile } from "@/components/app/primitives";
import { AddTaskButton } from "@/components/tasks/add-task-button";
import { TaskBoard } from "@/components/tasks/task-board";
import { db } from "@/db";
import { todayInTz } from "@/lib/dates";
import { requireUser } from "@/server/auth-guard";
import { getPreferences } from "@/server/services/preferences";
import { listTasks, TASK_VIEWS, taskStats, type TaskView } from "@/server/services/tasks";

export const metadata = { title: "Tasks" };

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function TasksPage(props: PageProps<"/tasks">) {
  const sp = await props.searchParams;
  const user = await requireUser();
  const prefs = await getPreferences(db, user.id);
  const today = todayInTz(prefs.timeZone);
  const view = (TASK_VIEWS as readonly string[]).includes(one(sp.view)) ? (one(sp.view) as TaskView) : "today";
  const sort = ["due", "priority", "created"].includes(one(sp.sort)) ? (one(sp.sort) as "due") : "manual";
  const priority = ["low", "medium", "high"].includes(one(sp.priority)) ? (one(sp.priority) as "low") : undefined;
  const q = one(sp.q).slice(0, 100);
  const cat = one(sp.cat).slice(0, 64);
  const tag = one(sp.tag).slice(0, 32);

  const [tasks, stats] = await Promise.all([
    listTasks(db, user.id, { view, today, q: q || undefined, sort, priority, categoryId: cat || undefined, tag: tag || undefined }),
    taskStats(db, user.id, today, prefs.weekStartsOn, prefs.timeZone),
  ]);
  const overdueIds = view === "today" ? tasks.filter((t) => t.dueDate && t.dueDate < today).map((t) => t.id) : [];

  return (
    <>
      <PageHeader title="Tasks" sticker="pencil" subtitle="Gentle lists for real days." actions={<AddTaskButton today={today} view={view} />} />
      <div className="mb-5 grid grid-cols-3 gap-3">
        <StatTile label="Done today" value={stats.completedToday} />
        <StatTile label="This week" value={stats.completedThisWeek} />
        <StatTile label="Open" value={stats.open} hint={stats.overdue ? `${stats.overdue} carried over` : undefined} />
      </div>
      <TaskBoard tasks={tasks} view={view} overdueIds={overdueIds} filters={{ q, sort, priority: priority ?? "", cat, tag }} />
    </>
  );
}
