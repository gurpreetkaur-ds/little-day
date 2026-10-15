import { PageHeader } from "@/components/app/primitives";
import { SelfCareBoard } from "@/components/selfcare/selfcare-board";
import { db } from "@/db";
import { todayInTz } from "@/lib/dates";
import { affirmationFor } from "@/lib/quotes";
import { requireUser } from "@/server/auth-guard";
import { getPreferences } from "@/server/services/preferences";
import { getMood, getWater, listFavoriteQuotes, listGoals, listJournal } from "@/server/services/selfcare";

export const metadata = { title: "Self-Care" };

export default async function SelfCarePage() {
  const user = await requireUser();
  const prefs = await getPreferences(db, user.id);
  const today = todayInTz(prefs.timeZone);
  const [water, mood, journal, goals, favs] = await Promise.all([
    getWater(db, user.id, today),
    getMood(db, user.id, today),
    listJournal(db, user.id, undefined, 60),
    listGoals(db, user.id),
    listFavoriteQuotes(db, user.id),
  ]);
  return (
    <>
      <PageHeader title="Self-Care" sticker="tea" subtitle="Optional and private. Take what helps, leave the rest." />
      <SelfCareBoard
        today={today}
        waterGoal={prefs.waterGoal}
        water={water}
        mood={mood ? { mood: mood.mood, energy: mood.energy, sleepHours: mood.sleepHours } : null}
        affirmation={affirmationFor(today)}
        entries={journal.rows.map((e) => ({ ...e, createdAt: e.createdAt.toISOString() }))}
        goals={goals}
        favoriteQuotes={favs}
      />
    </>
  );
}
