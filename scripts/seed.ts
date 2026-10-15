/**
 * Local development seed: creates a demo account with sample data.
 * Refuses to run against production.
 *   npm run db:seed   → demo@littleday.local / little-day-demo
 */
import { loadEnvConfig } from "@next/env";

loadEnvConfig(process.cwd());

async function main() {
  if (process.env.NODE_ENV === "production" || process.env.VERCEL_ENV === "production") {
    throw new Error("Refusing to seed a production database.");
  }
  const { auth } = await import("../src/lib/auth");
  const { db } = await import("../src/db");
  const { user } = await import("../src/db/schema");
  const { eq } = await import("drizzle-orm");
  const tasks = await import("../src/server/services/tasks");
  const events = await import("../src/server/services/events");
  const finance = await import("../src/server/services/finance");
  const selfcare = await import("../src/server/services/selfcare");
  const { updatePreferences } = await import("../src/server/services/preferences");
  const { todayInTz, addDays, monthOf } = await import("../src/lib/dates");

  const email = "demo@littleday.local";
  const existing = await db.select().from(user).where(eq(user.email, email));
  if (existing[0]) {
    console.log(`Demo user already exists: ${email}`);
    return;
  }
  const res = await auth.api.signUpEmail({ body: { name: "Robin", email, password: "little-day-demo" } });
  const uid = res.user.id;
  const tz = "America/New_York";
  await updatePreferences(db, uid, { timeZone: tz });
  const today = todayInTz(tz);
  const cats = await finance.listCategories(db, uid);
  const cat = (kind: string, name: string) => cats.find((c) => c.kind === kind && c.name === name)?.id ?? null;

  await tasks.createTask(db, uid, { title: "Read chapter 3", dueDate: today, priority: "high", icon: "📚", color: "lavender", categoryId: cat("task", "Study"), stickers: [{ ref: "lib:book", size: "md", position: "top-right" }], subtasks: [{ title: "Skim headings" }, { title: "Take notes" }] });
  await tasks.createTask(db, uid, { title: "Water the plants", dueDate: today, icon: "🪴", color: "sage", recurrence: { freq: "weekly", interval: 1 }, stickers: [{ ref: "lib:plant", size: "sm", position: "top-right" }] });
  await tasks.createTask(db, uid, { title: "Reply to Sam's email", dueDate: addDays(today, -1), icon: "✉️", tags: ["work"] });
  await tasks.createTask(db, uid, { title: "Plan weekend picnic", dueDate: addDays(today, 3), icon: "🧺", color: "butter", stickers: [{ ref: "lib:strawberry", size: "md", position: "top-left" }] });
  await tasks.createTask(db, uid, { title: "Call the dentist", priority: "low", icon: "🦷" });

  await events.createEvent(db, uid, { title: "Coffee with Mia", kind: "meeting", startDate: today, startTime: "15:00", endTime: "16:00", timeZone: tz, icon: "☕", color: "sky", reminders: [30] });
  await events.createEvent(db, uid, { title: "Yoga class", kind: "class", startDate: addDays(today, 1), startTime: "18:30", endTime: "19:30", timeZone: tz, icon: "🧘", color: "lavender", recurrence: { freq: "weekly", interval: 1 } });
  await events.createEvent(db, uid, { title: "Mum's birthday", kind: "birthday", allDay: true, startDate: addDays(today, 9), timeZone: tz, icon: "🎂", stickers: [{ ref: "lib:cake", size: "md", position: "top-right" }] });

  const m = monthOf(today);
  await finance.createTransaction(db, uid, { type: "income", title: "Salary", amount: "3200", currency: "USD", occurredOn: `${m}-01`, categoryId: cat("finance", "Salary"), isRecurring: true });
  await finance.createTransaction(db, uid, { type: "expense", title: "Groceries", amount: "86.40", currency: "USD", occurredOn: today, categoryId: cat("finance", "Groceries"), icon: "🧺" });
  await finance.createTransaction(db, uid, { type: "expense", title: "Music streaming", amount: "10.99", currency: "USD", occurredOn: `${m}-05`, categoryId: cat("finance", "Subscriptions"), isRecurring: true, icon: "🎧" });
  await finance.createTransaction(db, uid, { type: "expense", title: "Lunch with Mia", amount: "18.50", currency: "USD", occurredOn: addDays(today, -2), categoryId: cat("finance", "Food") });
  await finance.setBudget(db, uid, null, "1800", "USD");
  await finance.setBudget(db, uid, cat("finance", "Food"), "250", "USD");
  await finance.upsertSavingsGoal(db, uid, { name: "Trip to Kyoto", icon: "✈️", target: "2400", saved: "640", currency: "USD" });

  await selfcare.setWater(db, uid, today, 3);
  await selfcare.upsertMood(db, uid, today, { mood: 4, energy: 3, sleepHours: 7.5 });
  await selfcare.upsertJournal(db, uid, { kind: "gratitude", body: "The sunny walk to the station this morning.", icon: "☀️" });
  await selfcare.addGoal(db, uid, "Stretch for 2 minutes", "🧘");
  console.log(`✓ Seeded demo user ${email} / little-day-demo`);
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  });
