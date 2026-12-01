import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Database } from "@/db";
import { zonedToUtc } from "@/lib/dates";
import { inWindow, nudgeMessage, nudgeTimes, repeatingReminderTimes } from "@/lib/reminders";
import { isValidStickerRef, searchStickers, STICKERS } from "@/lib/stickers";
import { journalInputSchema } from "@/lib/validation";
import * as finance from "@/server/services/finance";
import * as prefs from "@/server/services/preferences";
import * as tasks from "@/server/services/tasks";
import { createTestDb, createUser } from "../helpers/db";

const settings = { everyHours: 1, start: "09:00", end: "21:00", upcoming: true, pending: true, overdue: true };
const today = "2026-11-30";

describe("hourly check-ins", () => {
  it("lists slots across the active window", () => {
    expect(nudgeTimes("09:00", "12:00", 1)).toEqual(["09:00", "10:00", "11:00", "12:00"]);
    expect(nudgeTimes("08:30", "21:00", 4)).toEqual(["08:30", "12:30", "16:30", "20:30"]);
    // A window crossing midnight is clipped to the end of the day.
    expect(nudgeTimes("22:00", "02:00", 1)).toEqual(["22:00", "23:00"]);
  });

  it("supports windows that cross midnight", () => {
    expect(inWindow("23:30", "22:00", "06:00")).toBe(true);
    expect(inWindow("05:59", "22:00", "06:00")).toBe(true);
    expect(inWindow("12:00", "22:00", "06:00")).toBe(false);
    expect(inWindow("21:01", "09:00", "21:00")).toBe(false);
  });

  it("summarises upcoming, pending and overdue tasks", () => {
    const list = [
      { title: "Call mom", dueDate: today, dueTime: "10:30", icon: "📞" },
      { title: "Laundry", dueDate: today, dueTime: null, icon: null },
      { title: "Essay", dueDate: "2026-11-28", dueTime: null, icon: null },
      { title: "Tomorrow thing", dueDate: "2026-12-01", dueTime: "09:00", icon: null },
    ];
    const msg = nudgeMessage(list, today, "10:00", settings)!;
    expect(msg.body).toContain("Coming up: 📞 Call mom at 10:30 AM");
    expect(msg.body).toContain("1 task left for today");
    expect(msg.body).toContain("1 waiting from before");
    expect(msg.body).not.toContain("Tomorrow thing");
  });

  it("stays quiet when there is nothing to mention", () => {
    expect(nudgeMessage([], today, "10:00", settings)).toBeNull();
    const onlyOverdue = [{ title: "Old", dueDate: "2026-11-01", dueTime: null, icon: null }];
    expect(nudgeMessage(onlyOverdue, today, "10:00", { ...settings, overdue: false })).toBeNull();
  });
});

describe("repeating task reminders", () => {
  const tz = "America/New_York";
  const first = zonedToUtc(today, "09:00", tz).getTime();
  const window = { start: "09:00", end: "12:00" };

  it("repeats every interval inside the active hours, keeping k=0 as the original reminder", () => {
    const now = first - 5 * 60_000;
    const out = repeatingReminderTimes(first, 60, now, now + 24 * 3600_000, tz, window);
    expect(out.map((r) => r.k)).toEqual([0, 1, 2, 3]);
    expect(out[3].at - out[0].at).toBe(3 * 3600_000);
  });

  it("resumes from the current time for overdue tasks", () => {
    const now = first + 2.5 * 3600_000; // 11:30
    const out = repeatingReminderTimes(first, 30, now, now + 24 * 3600_000, tz, window);
    expect(out[0].k).toBe(5); // 11:30
    expect(out.map((r) => r.k)).toEqual([5, 6, 48, 49, 50, 51, 52, 53]); // 11:30, 12:00, then tomorrow 9:00–11:30 (24 h horizon)
  });
});

describe("services", () => {
  let db: Database;
  let close: () => Promise<void>;
  let user: string;
  beforeAll(async () => {
    ({ db, close } = await createTestDb());
    user = await createUser(db, "Mira");
  });
  afterAll(async () => close());

  it("stores and clears the repeat interval with the task's due date", async () => {
    const id = await tasks.createTask(db, user, { title: "Stretch", dueDate: today, dueTime: "10:00", remindMinutesBefore: 0, remindEveryMinutes: 60 });
    expect((await tasks.getTask(db, user, id)).remindEveryMinutes).toBe(60);
    await tasks.updateTask(db, user, id, { title: "Stretch", remindEveryMinutes: 60 });
    expect((await tasks.getTask(db, user, id)).remindEveryMinutes).toBeNull();
    await expect(tasks.createTask(db, user, { title: "x", dueDate: today, remindEveryMinutes: 5 })).rejects.toThrow();
  });

  it("saves check-in preferences with validation", async () => {
    await prefs.updateNotificationPrefs(db, user, { taskNudges: true, nudgeEveryHours: 2, nudgeStart: "08:00", nudgeEnd: "20:00", nudgeOverdue: false });
    const n = await prefs.getNotificationPrefs(db, user);
    expect(n).toMatchObject({ taskNudges: true, nudgeEveryHours: 2, nudgeStart: "08:00", nudgeEnd: "20:00", nudgeOverdue: false, nudgePending: true });
    await expect(prefs.updateNotificationPrefs(db, user, { nudgeEveryHours: 12 })).rejects.toThrow();
    await expect(prefs.updateNotificationPrefs(db, user, { nudgeStart: "25:00" })).rejects.toThrow();
  });

  it("breaks income down by category and builds a gap-free monthly history", async () => {
    const cats = await finance.listCategories(db, user, "finance");
    const salary = cats.find((c) => c.name === "Salary")!;
    const salaryId = salary.id;
    const food = cats.find((c) => c.name === "Food")!;
    await finance.createTransaction(db, user, { type: "income", title: "Pay", amount: "2000", currency: "USD", occurredOn: "2026-11-01", categoryId: salaryId });
    await finance.createTransaction(db, user, { type: "income", title: "Gift", amount: "50", currency: "USD", occurredOn: "2026-11-12" });
    await finance.createTransaction(db, user, { type: "expense", title: "Lunch", amount: "12.50", currency: "USD", occurredOn: "2026-11-12", categoryId: food.id });
    await finance.createTransaction(db, user, { type: "income", title: "Pay", amount: "1800", currency: "USD", occurredOn: "2026-09-01", categoryId: salaryId });
    await finance.createTransaction(db, user, { type: "income", title: "Yen", amount: "1000", currency: "JPY", occurredOn: "2026-11-02" });

    const ov = await finance.financeOverview(db, user, "2026-11", "USD");
    expect(ov.incomeByCategory).toEqual([
      expect.objectContaining({ name: "Salary", icon: salary.icon, amountMinor: 200000, count: 1, share: 97.6 }),
      expect.objectContaining({ name: "Other income", amountMinor: 5000, count: 1 }),
    ]);

    const h = await finance.monthlyHistory(db, user, "2026-11", "USD", 4);
    expect(h.map((m) => m.month)).toEqual(["2026-11", "2026-10", "2026-09", "2026-08"]);
    expect(h[0]).toMatchObject({ incomeMinor: 205000, expenseMinor: 1250, netMinor: 203750, incomeCount: 2, expenseCount: 1 });
    expect(h[0].topIncome).toEqual({ name: "Salary", icon: salary.icon, amountMinor: 200000 });
    expect(h[1]).toMatchObject({ incomeMinor: 0, incomeCount: 0, expenseCount: 0, topIncome: null });
    expect(h[2]).toMatchObject({ incomeMinor: 180000, incomeCount: 1 });
  });
});

describe("sticker library", () => {
  it("has unique keys and every sticker validates", () => {
    const keys = STICKERS.map((s) => s.key);
    expect(new Set(keys).size).toBe(keys.length);
    expect(keys.length).toBeGreaterThanOrEqual(70);
    for (const k of ["pin", "plane", "restaurant", "coffee", "bag", "cat", "party", "rain", "home"]) expect(isValidStickerRef(`lib:${k}`)).toBe(true);
  });

  it("searches by keyword and category", () => {
    expect(searchStickers("beach").map((s) => s.key)).toContain("palm");
    expect(searchStickers("", "pets").every((s) => s.category === "pets")).toBe(true);
    expect(searchStickers("weather").length).toBeGreaterThanOrEqual(6);
  });

  it("accepts memory journal entries", () => {
    expect(journalInputSchema.parse({ kind: "memory", body: "Beach day :palm: :icecream:" }).kind).toBe("memory");
  });
});
