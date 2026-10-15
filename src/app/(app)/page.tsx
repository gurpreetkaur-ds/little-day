import Link from "next/link";
import { EmptyState, Panel, PanelTitle, ProgressRing, StatTile } from "@/components/app/primitives";
import { QuoteCard } from "@/components/home/quote-card";
import { MiniCalendar, MoodCheckin, QuickActions, QuickCalc, TodayTasks, WaterTracker, WeekBars } from "@/components/home/widgets";
import { StickerArt } from "@/components/stickers/sticker-art";
import { db } from "@/db";
import { addDays, formatDateLabel, formatTimeLabel, greetingFor, monthBounds, monthOf, timeInTz } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { requireUser } from "@/server/auth-guard";
import { listOccurrences, upcomingBirthdays } from "@/server/services/events";
import { spendingOnDay } from "@/server/services/finance";
import { getPreferences } from "@/server/services/preferences";
import { getMood, getWater, listFavoriteQuotes } from "@/server/services/selfcare";
import { listTasks, taskStats, tasksInRange } from "@/server/services/tasks";
import { todayInTz } from "@/lib/dates";

export const metadata = { title: "Home" };

export default async function HomePage() {
  const user = await requireUser();
  const prefs = await getPreferences(db, user.id);
  const today = todayInTz(prefs.timeZone);
  const month = monthOf(today);
  const { start, end } = monthBounds(month);
  const [dueTasks, stats, todayEvents, monthEvents, monthTasks, water, mood, spend, favs, birthdays] = await Promise.all([
    listTasks(db, user.id, { view: "today", today, sort: "due", limit: 12 }),
    taskStats(db, user.id, today, prefs.weekStartsOn, prefs.timeZone),
    listOccurrences(db, user.id, today, today),
    listOccurrences(db, user.id, start, end),
    tasksInRange(db, user.id, start, end),
    getWater(db, user.id, today),
    getMood(db, user.id, today),
    spendingOnDay(db, user.id, today, prefs.currency),
    listFavoriteQuotes(db, user.id),
    upcomingBirthdays(db, user.id, today, 30),
  ]);
  const hour = Number(timeInTz(new Date(), prefs.timeZone).slice(0, 2));
  const firstName = user.name.split(" ")[0];
  const pct = stats.todayTotal + stats.overdue > 0 ? Math.round((stats.todayDone / (stats.todayTotal + stats.overdue)) * 100) : 0;
  const marked = [...new Set([...monthEvents.map((o) => o.date), ...monthTasks.filter((t) => t.status === "open").map((t) => t.dueDate!)])];
  const upcoming = (await listOccurrences(db, user.id, addDays(today, 1), addDays(today, 7))).slice(0, 4);

  return (
    <div className="grid gap-5">
      <header className="flex items-end justify-between gap-3">
        <div>
          <p className="text-sm text-muted-foreground">{formatDateLabel(today, { weekday: "long", month: "long", day: "numeric" })}</p>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-[28px]">
            {greetingFor(hour)}, {firstName}
          </h1>
        </div>
      </header>

      <QuoteCard favorites={favs} />

      <QuickActions />

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <div className="grid content-start gap-5">
          <Panel>
            <div className="mb-4 flex items-center gap-4">
              <ProgressRing value={pct} label={`${pct}% of today's tasks done`}>
                <span className="tabular text-sm font-semibold">{pct}%</span>
              </ProgressRing>
              <div className="min-w-0">
                <h2 className="text-[15px] font-semibold">Today&apos;s tasks</h2>
                <p className="text-sm text-muted-foreground">
                  {stats.todayDone} done · {stats.dueToday} to go
                  {stats.overdue > 0 && ` · ${stats.overdue} carried over`}
                </p>
              </div>
              <Link href="/tasks" className="ml-auto shrink-0 text-sm font-medium text-primary">
                All tasks
              </Link>
            </div>
            <TodayTasks tasks={dueTasks} />
            {stats.overdue > 0 && (
              <p className="mt-3 text-xs text-muted-foreground">
                Some tasks carried over — that&apos;s completely normal. Use{" "}
                <Link href="/companion" className="font-medium text-primary">
                  Reset my day
                </Link>{" "}
                to gently move them.
              </p>
            )}
          </Panel>

          <Panel>
            <PanelTitle action={<Link href="/calendar" className="text-sm font-medium text-primary">Calendar</Link>}>Today&apos;s plans</PanelTitle>
            {todayEvents.length === 0 ? (
              <p className="py-2 text-sm text-muted-foreground">No events today — a calm day ahead.</p>
            ) : (
              <ul className="grid gap-2">
                {todayEvents.map((o) => (
                  <li key={`${o.eventId}-${o.date}`} data-tone={o.event.color ?? "stone"} className="flex items-center gap-3 rounded-xl bg-[var(--tone-soft)] px-3 py-2.5">
                    <span className="text-lg" aria-hidden>{o.event.icon ?? "📅"}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-[var(--tone-ink)]">{o.event.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {o.event.allDay ? "All day" : `${formatTimeLabel(timeInTz(o.startsAt, prefs.timeZone))} – ${formatTimeLabel(timeInTz(o.endsAt, prefs.timeZone))}`}
                        {o.event.location && ` · ${o.event.location}`}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {upcoming.length > 0 && (
              <>
                <p className="mt-4 mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">Coming up</p>
                <ul className="grid gap-1.5 text-sm">
                  {upcoming.map((o) => (
                    <li key={`${o.eventId}-${o.date}`} className="flex items-center gap-2">
                      <span aria-hidden>{o.event.icon ?? "•"}</span>
                      <span className="min-w-0 flex-1 truncate">{o.event.title}</span>
                      <span className="text-xs text-muted-foreground">{formatDateLabel(o.date, { weekday: "short", day: "numeric" })}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
            {birthdays.length > 0 && (
              <div className="mt-4 flex items-center gap-3 rounded-xl border border-dashed p-3">
                <StickerArt name="cake" size={36} />
                <p className="text-sm">
                  <span className="font-medium">{birthdays[0].title}</span>{" "}
                  <span className="text-muted-foreground">{birthdays[0].inDays === 0 ? "is today! 🎉" : `in ${birthdays[0].inDays} day${birthdays[0].inDays === 1 ? "" : "s"}`}</span>
                </p>
              </div>
            )}
          </Panel>

          <Panel>
            <PanelTitle action={<Link href="/insights" className="text-sm font-medium text-primary">Insights</Link>}>This week</PanelTitle>
            {stats.completedThisWeek === 0 ? (
              <EmptyState sticker="sparkles" title="Your week is just getting started" className="py-4" />
            ) : (
              <>
                <WeekBars week={stats.week} />
                <p className="mt-2 text-sm text-muted-foreground">
                  {stats.completedThisWeek} task{stats.completedThisWeek === 1 ? "" : "s"} completed this week. Every one counts.
                </p>
              </>
            )}
          </Panel>
        </div>

        <div className="grid content-start gap-5">
          <Panel>
            <MiniCalendar month={month} marked={marked} />
          </Panel>

          <Panel>
            <PanelTitle>How are you today?</PanelTitle>
            <MoodCheckin initial={mood ? { mood: mood.mood, energy: mood.energy } : null} />
          </Panel>

          <Panel>
            <PanelTitle>Water 💧</PanelTitle>
            <WaterTracker initial={water} goal={prefs.waterGoal} />
          </Panel>

          <div className="grid grid-cols-2 gap-3">
            <StatTile label="Spent today" value={formatMoney(spend.totalMinor, prefs.currency)} hint={`${spend.count} expense${spend.count === 1 ? "" : "s"}`} />
            <StatTile label="Open tasks" value={stats.open} hint={`${stats.completedToday} done today`} />
          </div>

          <Panel>
            <PanelTitle action={<Link href="/calculator" className="text-sm font-medium text-primary">Calculator</Link>}>Quick calc</PanelTitle>
            <QuickCalc />
          </Panel>
        </div>
      </div>
    </div>
  );
}
