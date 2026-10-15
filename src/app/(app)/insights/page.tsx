import Link from "next/link";
import { EmptyState, Panel, PanelTitle, StatTile } from "@/components/app/primitives";
import { CashflowChart, CategoryBars, DailyBars, MoodLine } from "@/components/charts/charts";
import { PageHeader } from "@/components/app/primitives";
import { db } from "@/db";
import { addDays, monthOf, todayInTz } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { LABEL_META, type SentimentLabel } from "@/lib/sentiment/types";
import { requireUser } from "@/server/auth-guard";
import { financeOverview, monthlyTrend } from "@/server/services/finance";
import { getPreferences } from "@/server/services/preferences";
import { moodTrend } from "@/server/services/selfcare";
import { taskStats } from "@/server/services/tasks";

export const metadata = { title: "Insights" };

export default async function InsightsPage() {
  const user = await requireUser();
  const prefs = await getPreferences(db, user.id);
  const today = todayInTz(prefs.timeZone);
  const month = monthOf(today);
  const [stats, trend, overview, mood] = await Promise.all([
    taskStats(db, user.id, today, prefs.weekStartsOn, prefs.timeZone),
    monthlyTrend(db, user.id, month, prefs.currency, 6),
    financeOverview(db, user.id, month, prefs.currency),
    prefs.moodTrendsEnabled ? moodTrend(db, user.id, today, 30) : Promise.resolve(null),
  ]);
  const total30 = stats.last30.reduce((a, d) => a + d.completed, 0);
  const activeDays = stats.last30.filter((d) => d.completed > 0).length;
  const best = stats.last30.reduce((a, d) => (d.completed > a.completed ? d : a), stats.last30[0]);
  const moodByDay = new Map(mood?.days.map((d) => [d.day, d.mood]) ?? []);
  const moodSeries = Array.from({ length: 30 }, (_, i) => {
    const day = addDays(today, i - 29);
    return { day, mood: moodByDay.get(day) ?? null };
  });
  const avgSleep = mood?.days.filter((d) => d.sleepHours !== null).map((d) => d.sleepHours!) ?? [];

  return (
    <>
      <PageHeader title="Insights" sticker="sparkles" subtitle="Patterns, not grades. Look for what helps you." />
      <div className="grid gap-5">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatTile label="Tasks done (30 days)" value={total30} />
          <StatTile label="Active days" value={`${activeDays}/30`} hint="Days with at least one task done" />
          <StatTile label="Spent this month" value={formatMoney(overview.expenseMinor, prefs.currency)} hint={overview.expenseChange !== null ? `${overview.expenseChange > 0 ? "+" : ""}${overview.expenseChange}% vs last month` : undefined} />
          <StatTile label="Savings rate" value={overview.savingsRate !== null ? `${overview.savingsRate}%` : "—"} hint="This month" />
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          <Panel>
            <PanelTitle>Productivity · last 30 days</PanelTitle>
            {total30 === 0 ? (
              <EmptyState sticker="plant" title="Your garden is just planted" className="py-6">Complete a task and it shows up here.</EmptyState>
            ) : (
              <>
                <DailyBars data={stats.last30.map((d) => ({ day: d.day, value: d.completed }))} label="Tasks completed" />
                <p className="mt-2 text-sm text-muted-foreground">
                  Your busiest day was {new Date(`${best.day}T12:00:00Z`).toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" })} with {best.completed} tasks. Consistency beats intensity, and you&apos;re building it.
                </p>
              </>
            )}
          </Panel>
          <Panel>
            <PanelTitle>Spending · last 6 months</PanelTitle>
            <CashflowChart data={trend} currency={prefs.currency} />
          </Panel>
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          <Panel>
            <PanelTitle>Where your money went this month</PanelTitle>
            {overview.byCategory.length ? <CategoryBars items={overview.byCategory.slice(0, 8)} currency={prefs.currency} /> : <p className="text-sm text-muted-foreground">No expenses yet this month.</p>}
          </Panel>
          <Panel>
            <PanelTitle action={<Link href="/settings#privacy" className="text-xs text-muted-foreground">Privacy</Link>}>Mood · last 30 days</PanelTitle>
            {!mood ? (
              <p className="text-sm text-muted-foreground">Mood trends are turned off. You can turn them on in Settings.</p>
            ) : mood.days.length === 0 ? (
              <EmptyState sticker="cloud" title="No check-ins yet" className="py-6">Tap a mood on Home each day to see patterns here. It&apos;s private to you.</EmptyState>
            ) : (
              <>
                <MoodLine data={moodSeries} />
                <div className="mt-3 flex flex-wrap gap-2 text-xs text-muted-foreground">
                  {avgSleep.length > 0 && <span className="rounded-full bg-muted px-2.5 py-1">Avg sleep {(avgSleep.reduce((a, b) => a + b, 0) / avgSleep.length).toFixed(1)} h</span>}
                  {mood.sentiments.map((s) => (
                    <span key={s.label} className="rounded-full bg-muted px-2.5 py-1">
                      {LABEL_META[s.label as SentimentLabel]?.emoji} {LABEL_META[s.label as SentimentLabel]?.title ?? s.label} × {s.count}
                    </span>
                  ))}
                </div>
              </>
            )}
          </Panel>
        </div>
      </div>
    </>
  );
}
