import { PageHeader } from "@/components/app/primitives";
import { Companion } from "@/components/companion/companion";
import { db } from "@/db";
import { todayInTz } from "@/lib/dates";
import { aiConfigured } from "@/lib/sentiment/analyze";
import { requireUser } from "@/server/auth-guard";
import { getPreferences } from "@/server/services/preferences";
import { getMood, listSentiment } from "@/server/services/selfcare";
import { suggestTasksForEnergy, taskStats } from "@/server/services/tasks";

export const metadata = { title: "AI Companion" };

export default async function CompanionPage() {
  const user = await requireUser();
  const prefs = await getPreferences(db, user.id);
  const today = todayInTz(prefs.timeZone);
  const mood = await getMood(db, user.id, today);
  const [history, suggestions, stats] = await Promise.all([
    prefs.aiEnabled ? listSentiment(db, user.id, 10) : Promise.resolve([]),
    prefs.aiEnabled && mood?.energy ? suggestTasksForEnergy(db, user.id, today, mood.energy) : Promise.resolve([]),
    taskStats(db, user.id, today, prefs.weekStartsOn, prefs.timeZone),
  ]);
  return (
    <>
      <PageHeader title="AI Companion" sticker="cloud" subtitle="Reflect, reset and take one gentle step. Optional and private." />
      <Companion
        aiEnabled={prefs.aiEnabled}
        aiProviderConfigured={aiConfigured()}
        energy={mood?.energy ?? null}
        suggestions={suggestions.map((t) => ({ id: t.id, title: t.title, icon: t.icon, priority: t.priority }))}
        history={history.map((h) => ({ id: h.id, label: h.label, confidence: h.confidence, source: h.source, createdAt: h.createdAt.toISOString() }))}
        incompleteToday={stats.dueToday + stats.overdue}
      />
    </>
  );
}
