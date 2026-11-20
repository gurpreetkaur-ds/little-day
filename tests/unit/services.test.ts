import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Database } from "@/db";
import * as events from "@/server/services/events";
import * as finance from "@/server/services/finance";
import * as tasks from "@/server/services/tasks";
import { createTestDb, createUser } from "../helpers/db";

let db: Database;
let close: () => Promise<void>;
let user: string;
const today = "2026-10-15";

beforeAll(async () => {
  ({ db, close } = await createTestDb());
  user = await createUser(db, "Dana");
});
afterAll(async () => close());

describe("tasks", () => {
  it("persists stickers, icons, tags and subtasks", async () => {
    const id = await tasks.createTask(db, user, {
      title: "Read chapter 3",
      dueDate: today,
      icon: "📚",
      color: "lavender",
      tags: ["Study", "study", "reading"],
      stickers: [{ ref: "lib:book", size: "md", position: "top-right" }],
      subtasks: [{ title: "Skim" }, { title: "Notes" }],
    });
    const t = await tasks.getTask(db, user, id);
    expect(t.stickers).toEqual([{ ref: "lib:book", size: "md", position: "top-right" }]);
    expect(t.icon).toBe("📚");
    expect(t.tags.sort()).toEqual(["reading", "study"]);
    expect(t.subtasks.map((s) => s.title)).toEqual(["Skim", "Notes"]);
  });

  it("rejects unknown stickers", async () => {
    await expect(
      tasks.createTask(db, user, { title: "x", stickers: [{ ref: "lib:../../etc/passwd", size: "md", position: "top-right" }] }),
    ).rejects.toThrow();
  });

  it("spawns exactly one next instance for recurring tasks, even when toggled repeatedly", async () => {
    const id = await tasks.createTask(db, user, { title: "Water plants", dueDate: today, recurrence: { freq: "weekly", interval: 1 } });
    const first = await tasks.setTaskDone(db, user, id, true);
    expect(first.nextId).toBeTruthy();
    await tasks.setTaskDone(db, user, id, false);
    const again = await tasks.setTaskDone(db, user, id, true);
    expect(again.nextId).toBeNull();
    const upcoming = await tasks.listTasks(db, user, { view: "upcoming", today, q: "Water plants" });
    expect(upcoming).toHaveLength(1);
    expect(upcoming[0].dueDate).toBe("2026-10-22");
  });

  it("reset-my-day keeps the top tasks and moves the rest to tomorrow", async () => {
    const u = await createUser(db, "Reset");
    for (const [title, priority, due] of [
      ["a", "low", today], ["b", "high", "2026-10-10"], ["c", "medium", today], ["d", "high", today], ["e", "low", "2026-10-01"],
    ] as const) {
      await tasks.createTask(db, u, { title, priority, dueDate: due });
    }
    const plan = await tasks.applyResetDay(db, u, today, 3);
    expect(plan.keep.map((t) => t.title)).toEqual(["b", "d", "c"]);
    const tomorrow = await tasks.listTasks(db, u, { view: "upcoming", today });
    expect(tomorrow.map((t) => t.title).sort()).toEqual(["a", "e"]);
    expect(tomorrow.every((t) => t.dueDate === "2026-10-16")).toBe(true);
  });
});

describe("calendar", () => {
  it("editing reminders replaces them instead of duplicating", async () => {
    const id = await events.createEvent(db, user, {
      title: "Class", startDate: today, startTime: "09:00", timeZone: "UTC", reminders: [10, 10, 60],
      recurrence: { freq: "weekly", interval: 1 },
    });
    expect((await events.getEvent(db, user, id)).reminders).toEqual([10, 60]);
    for (let i = 0; i < 3; i++) {
      await events.updateEvent(db, user, id, {
        title: "Class", startDate: today, startTime: "09:00", timeZone: "UTC", reminders: [30], recurrence: { freq: "weekly", interval: 1 },
      });
    }
    expect((await events.getEvent(db, user, id)).reminders).toEqual([30]);
    const occ = await events.listOccurrences(db, user, today, "2026-11-05");
    expect(occ.filter((o) => o.eventId === id)).toHaveLength(4);
  });

  it("moves or deletes a single occurrence without touching the series", async () => {
    const id = await events.createEvent(db, user, {
      title: "Yoga", startDate: today, startTime: "18:00", timeZone: "UTC", recurrence: { freq: "daily", interval: 1, count: 5 },
    });
    await events.deleteEvent(db, user, id, "2026-10-16");
    const newId = await events.rescheduleEvent(db, user, id, "2026-10-25", "2026-10-17");
    const occ = (await events.listOccurrences(db, user, today, "2026-10-31")).filter((o) => o.event.title === "Yoga");
    expect(occ.map((o) => o.date)).toEqual(["2026-10-15", "2026-10-18", "2026-10-19", "2026-10-25"]);
    expect(occ.at(-1)!.eventId).toBe(newId);
  });

  it("bill reminders are suggested, created on approval, and never duplicated", async () => {
    const tx = await finance.createTransaction(db, user, {
      type: "expense", title: "Phone", amount: "30", currency: "USD", occurredOn: "2026-10-05", isRecurring: true,
    });
    expect((await events.billReminderSuggestions(db, user)).map((s) => s.id)).toContain(tx.id);
    const a = await events.acceptBillReminder(db, user, tx.id, "UTC");
    const b = await events.acceptBillReminder(db, user, tx.id, "UTC");
    expect(a).toBe(b);
    expect((await events.billReminderSuggestions(db, user)).map((s) => s.id)).not.toContain(tx.id);
  });

  it("birthdays repeat yearly by default", async () => {
    await events.createEvent(db, user, { title: "Mum", kind: "birthday", allDay: true, startDate: "1970-11-02", timeZone: "UTC" });
    const b = await events.upcomingBirthdays(db, user, today);
    expect(b.find((x) => x.title === "Mum")).toMatchObject({ date: "2026-11-02", inDays: 18 });
  });
});

describe("finance", () => {
  it("calculates monthly totals, budgets and changes with exact integers", async () => {
    const u = await createUser(db, "Eve");
    const cats = await finance.listCategories(db, u, "finance");
    const food = cats.find((c) => c.name === "Food")!;
    await finance.createTransaction(db, u, { type: "income", title: "Pay", amount: "3000", currency: "USD", occurredOn: "2026-10-01" });
    for (const amt of ["0.10", "0.20", "19.99"]) {
      await finance.createTransaction(db, u, { type: "expense", title: "Snack", amount: amt, currency: "USD", occurredOn: "2026-10-03", categoryId: food.id });
    }
    await finance.createTransaction(db, u, { type: "expense", title: "Lunch", amount: "10", currency: "USD", occurredOn: "2026-09-10", categoryId: food.id });
    await finance.createTransaction(db, u, { type: "expense", title: "Abroad", amount: "500", currency: "JPY", occurredOn: "2026-10-03" });
    await finance.setBudget(db, u, food.id, "25", "USD");
    await finance.setBudget(db, u, null, "1000", "USD");

    const ov = await finance.financeOverview(db, u, "2026-10", "USD");
    expect(ov.incomeMinor).toBe(300000);
    expect(ov.expenseMinor).toBe(2029);
    expect(ov.netMinor).toBe(297971);
    expect(ov.savingsRate).toBe(99.3);
    expect(ov.expenseChange).toBe(102.9);
    expect(ov.budgetStatus[0]).toMatchObject({ name: "Food", spentMinor: 2029, limitMinor: 2500, utilization: 81.2 });
    expect(ov.overallBudget).toMatchObject({ remainingMinor: 97971 });
    expect(ov.otherCurrencies).toEqual([{ currency: "JPY", count: 1 }]);
    // September's −10.00 carries into October; October's balance carries into November.
    expect(ov.carriedInMinor).toBe(-1000);
    expect(ov.closingMinor).toBe(296971);
    expect(ov.transactionCount).toBe(5);
    expect((await finance.financeOverview(db, u, "2026-11", "USD")).carriedInMinor).toBe(296971);

    const csv = await finance.transactionsCsv(db, u, "2026-10");
    expect(csv).toContain("-19.99,USD,Food");
    expect(csv).toContain("-500,JPY");
  });

  it("neutralises spreadsheet formulas in CSV export", async () => {
    const u = await createUser(db, "Csv");
    await finance.createTransaction(db, u, { type: "expense", title: "=HYPERLINK(\"x\")", amount: "1", currency: "USD", occurredOn: today });
    const csv = await finance.transactionsCsv(db, u);
    expect(csv).toContain(`"'=HYPERLINK(""x"")"`);
  });

  it("rejects invalid amounts on the server", async () => {
    await expect(
      finance.createTransaction(db, user, { type: "expense", title: "x", amount: "-5", currency: "USD", occurredOn: today }),
    ).rejects.toThrow();
    await expect(
      finance.createTransaction(db, user, { type: "expense", title: "x", amount: "1.999", currency: "USD", occurredOn: today }),
    ).rejects.toThrow();
  });
});
