import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Database } from "@/db";
import * as schema from "@/db/schema";
import { NotFoundError } from "@/server/services/common";
import * as events from "@/server/services/events";
import * as finance from "@/server/services/finance";
import * as selfcare from "@/server/services/selfcare";
import * as tasks from "@/server/services/tasks";
import { exportUserData } from "@/server/services/account";
import { createTestDb, createUser } from "../helpers/db";

/**
 * Two users share one database. Every service call is made as one user against the other
 * user's records and must fail or return nothing — this is the server-side authorization
 * boundary, independent of the UI.
 */

let db: Database;
let close: () => Promise<void>;
let alice: string;
let bob: string;
const today = "2026-10-15";

beforeAll(async () => {
  ({ db, close } = await createTestDb());
  alice = await createUser(db, "Alice");
  bob = await createUser(db, "Bob");
});
afterAll(async () => close());

describe("authorization: tasks", () => {
  it("never lets one user read, modify or delete another user's tasks", async () => {
    const id = await tasks.createTask(db, alice, { title: "Alice's secret task", dueDate: today, subtasks: [{ title: "step" }] });
    await expect(tasks.getTask(db, bob, id)).rejects.toBeInstanceOf(NotFoundError);
    await expect(tasks.updateTask(db, bob, id, { title: "pwned" })).rejects.toBeInstanceOf(NotFoundError);
    await expect(tasks.setTaskDone(db, bob, id, true)).rejects.toBeInstanceOf(NotFoundError);
    await expect(tasks.deleteTask(db, bob, id)).rejects.toBeInstanceOf(NotFoundError);
    await expect(tasks.archiveTask(db, bob, id, true)).rejects.toBeInstanceOf(NotFoundError);
    const sub = (await tasks.getTask(db, alice, id)).subtasks[0];
    await expect(tasks.setSubtaskDone(db, bob, sub.id, true)).rejects.toBeInstanceOf(NotFoundError);

    expect(await tasks.listTasks(db, bob, { view: "today", today })).toHaveLength(0);
    expect(await tasks.listTasks(db, bob, { view: "all", today, q: "secret" })).toHaveLength(0);

    await tasks.reorderTasks(db, bob, [id]);
    await tasks.rescheduleTasks(db, bob, [id], "2030-01-01");
    const after = await tasks.getTask(db, alice, id);
    expect(after.title).toBe("Alice's secret task");
    expect(after.dueDate).toBe(today);
    expect(after.status).toBe("open");
  });

  it("refuses to link another user's category", async () => {
    const [bobCat] = await finance.listCategories(db, bob, "task");
    await expect(tasks.createTask(db, alice, { title: "x", categoryId: bobCat.id })).rejects.toBeInstanceOf(NotFoundError);
  });

  it("keeps tags per-user", async () => {
    await tasks.createTask(db, alice, { title: "tagged", tags: ["private-tag"] });
    expect((await tasks.listUserTags(db, bob)).map((t) => t.name)).not.toContain("private-tag");
    expect(await tasks.listTasks(db, bob, { view: "all", today, tag: "private-tag" })).toHaveLength(0);
  });
});

describe("authorization: calendar", () => {
  it("isolates events and reminders", async () => {
    const id = await events.createEvent(db, alice, {
      title: "Alice's appointment",
      startDate: today,
      startTime: "10:00",
      timeZone: "Europe/London",
      reminders: [15],
    });
    await expect(events.getEvent(db, bob, id)).rejects.toBeInstanceOf(NotFoundError);
    await expect(
      events.updateEvent(db, bob, id, { title: "x", startDate: today, startTime: "10:00", timeZone: "UTC" }),
    ).rejects.toBeInstanceOf(NotFoundError);
    await expect(events.deleteEvent(db, bob, id)).rejects.toBeInstanceOf(NotFoundError);
    await expect(events.duplicateEvent(db, bob, id)).rejects.toBeInstanceOf(NotFoundError);
    expect(await events.listOccurrences(db, bob, "2026-10-01", "2026-10-31")).toHaveLength(0);
    expect(await events.listOccurrences(db, alice, "2026-10-01", "2026-10-31")).toHaveLength(1);
  });

  it("refuses to link another user's task to an event", async () => {
    const bobTask = await tasks.createTask(db, bob, { title: "bob task" });
    await expect(
      events.createEvent(db, alice, { title: "x", startDate: today, allDay: true, timeZone: "UTC", linkedTaskId: bobTask }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe("authorization: finance", () => {
  it("isolates transactions, accounts and budgets", async () => {
    const tx = await finance.createTransaction(db, alice, {
      type: "expense",
      title: "Alice rent",
      amount: "1200.00",
      currency: "USD",
      occurredOn: today,
    });
    await expect(
      finance.updateTransaction(db, bob, tx.id, { type: "expense", title: "x", amount: "1", currency: "USD", occurredOn: today }),
    ).rejects.toBeInstanceOf(NotFoundError);
    await expect(finance.deleteTransaction(db, bob, tx.id)).rejects.toBeInstanceOf(NotFoundError);
    expect((await finance.listTransactions(db, bob, {})).rows).toHaveLength(0);
    expect((await finance.financeOverview(db, bob, "2026-10", "USD")).expenseMinor).toBe(0);
    expect(await finance.transactionsCsv(db, bob)).not.toContain("Alice rent");

    const [aliceAcct] = await finance.listAccounts(db, alice);
    await expect(
      finance.createTransaction(db, bob, { type: "income", title: "x", amount: "1", currency: "USD", occurredOn: today, accountId: aliceAcct.id }),
    ).rejects.toBeInstanceOf(NotFoundError);
    await expect(finance.archiveAccount(db, bob, aliceAcct.id)).rejects.toBeInstanceOf(NotFoundError);

    const [aliceCat] = await finance.listCategories(db, alice, "finance");
    await expect(finance.setBudget(db, bob, aliceCat.id, "100", "USD")).rejects.toBeInstanceOf(NotFoundError);
  });

  it("does not create bill reminders from another user's transaction", async () => {
    const tx = await finance.createTransaction(db, alice, {
      type: "expense", title: "Streaming", amount: "9.99", currency: "USD", occurredOn: today, isRecurring: true,
    });
    await expect(events.acceptBillReminder(db, bob, tx.id, "UTC")).rejects.toBeInstanceOf(NotFoundError);
    expect(await events.billReminderSuggestions(db, bob)).toHaveLength(0);
  });
});

describe("authorization: journal, sentiment & stickers", () => {
  it("isolates journal entries and sentiment history", async () => {
    const id = await selfcare.upsertJournal(db, alice, { body: "dear diary" });
    await selfcare.saveSentiment(db, alice, {
      label: "calm", confidence: 0.6, explanation: "x", nextStep: "x", message: "x", suggestBreak: false, suggestBreakdown: false, source: "fallback",
    }, id);
    await expect(selfcare.upsertJournal(db, bob, { body: "overwrite" }, id)).rejects.toBeInstanceOf(NotFoundError);
    await expect(selfcare.deleteJournal(db, bob, id)).rejects.toBeInstanceOf(NotFoundError);
    expect((await selfcare.listJournal(db, bob)).rows).toHaveLength(0);
    expect(await selfcare.listSentiment(db, bob)).toHaveLength(0);
    await selfcare.deleteSentimentHistory(db, bob);
    expect(await selfcare.listSentiment(db, alice)).toHaveLength(1);
  });

  it("serves custom sticker bytes only to their owner", async () => {
    const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(32)]);
    const id = await selfcare.addCustomSticker(db, alice, "cat.png", png);
    expect(await selfcare.getCustomStickerData(db, bob, id)).toBeNull();
    expect(await selfcare.getCustomStickerData(db, alice, id)).not.toBeNull();
    await selfcare.deleteCustomSticker(db, bob, id);
    expect(await selfcare.getCustomStickerData(db, alice, id)).not.toBeNull();
  });

  it("rejects non-image and SVG uploads by content, not by name", async () => {
    await expect(selfcare.addCustomSticker(db, alice, "x.png", Buffer.from("<svg onload=alert(1)></svg>   "))).rejects.toThrow(/PNG/);
    await expect(selfcare.addCustomSticker(db, alice, "x.png", Buffer.alloc(600 * 1024, 1))).rejects.toThrow(/512/);
  });

  it("exports only the requesting user's data", async () => {
    const data = await exportUserData(db, bob);
    const json = JSON.stringify(data);
    expect(json).not.toContain("Alice");
    expect(json).not.toContain("dear diary");
    expect(data.profile.id).toBe(bob);
  });

  it("deleting one account leaves the other untouched", async () => {
    const carol = await createUser(db, "Carol");
    await tasks.createTask(db, carol, { title: "carol" });
    await db.delete(schema.user).where((await import("drizzle-orm")).eq(schema.user.id, carol));
    expect(await tasks.listTasks(db, carol, { view: "all", today })).toHaveLength(0);
    expect((await tasks.listTasks(db, alice, { view: "all", today })).length).toBeGreaterThan(0);
  });
});
