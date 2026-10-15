import { and, desc, eq, isNull } from "drizzle-orm";
import { AppDataProvider, type AppData } from "@/components/app/app-data";
import { AppShell } from "@/components/app/app-shell";
import { AppBackground } from "@/components/app/background";
import { QuickAddProvider } from "@/components/app/quick-add";
import { db } from "@/db";
import { task } from "@/db/schema";
import { todayInTz } from "@/lib/dates";
import { requireUser } from "@/server/auth-guard";
import { listAccounts, listCategories } from "@/server/services/finance";
import { getPreferences } from "@/server/services/preferences";
import { listCustomStickers, listFavoriteStickers } from "@/server/services/selfcare";
import { listUserTags } from "@/server/services/tasks";
import { signStickerUrl } from "@/server/signed-url";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await requireUser();
  const prefs = await getPreferences(db, user.id);
  const [categories, accounts, customStickers, favoriteStickers, tags, openTasks] = await Promise.all([
    listCategories(db, user.id),
    listAccounts(db, user.id),
    listCustomStickers(db, user.id),
    listFavoriteStickers(db, user.id),
    listUserTags(db, user.id),
    db
      .select({ id: task.id, title: task.title })
      .from(task)
      .where(and(eq(task.userId, user.id), eq(task.status, "open"), isNull(task.archivedAt)))
      .orderBy(desc(task.updatedAt))
      .limit(50),
  ]);

  const data: AppData = {
    user: { name: user.name, email: user.email },
    prefs: {
      currency: prefs.currency,
      timeZone: prefs.timeZone,
      weekStartsOn: prefs.weekStartsOn,
      waterGoal: prefs.waterGoal,
      palette: prefs.palette,
      aiEnabled: prefs.aiEnabled,
      saveCalculatorHistory: prefs.saveCalculatorHistory,
      moodTrendsEnabled: prefs.moodTrendsEnabled,
    },
    today: todayInTz(prefs.timeZone),
    categories: categories.map((c) => ({ id: c.id, kind: c.kind, name: c.name, icon: c.icon, color: c.color })),
    accounts: accounts.map((a) => ({ id: a.id, name: a.name, currency: a.currency })),
    customStickers: customStickers.map((s) => ({ ...s, url: signStickerUrl(s.id) })),
    favoriteStickers,
    tags: tags.map((t) => t.name),
    tasks: openTasks,
  };

  return (
    <AppDataProvider value={data}>
      <QuickAddProvider>
        <AppShell userName={user.name}>{children}</AppShell>
        <AppBackground timeZone={prefs.timeZone} colorMode={prefs.colorMode} />
      </QuickAddProvider>
    </AppDataProvider>
  );
}
