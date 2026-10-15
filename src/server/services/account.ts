import { eq } from "drizzle-orm";
import type { Database } from "@/db";
import * as s from "@/db/schema";
import { seedUserDefaults } from "./onboarding";

/** Everything we hold about a user, as JSON (custom sticker image bytes are omitted). */
export async function exportUserData(db: Database, userId: string) {
  const by = <T extends { userId: unknown }>(t: T) => eq(t.userId as never, userId);
  const [profile] = await db
    .select({ id: s.user.id, name: s.user.name, email: s.user.email, createdAt: s.user.createdAt })
    .from(s.user)
    .where(eq(s.user.id, userId));
  const [
    preferences, notifications, categories, tags, tasks, subtasks, events, reminders, accounts,
    transactions, budgets, savingsGoals, moods, water, journal, sentiments, goals, favoriteQuotes,
    favoriteStickers, customStickers, calculatorHistory,
  ] = await Promise.all([
    db.select().from(s.userPreference).where(by(s.userPreference)),
    db.select().from(s.notificationPreference).where(by(s.notificationPreference)),
    db.select().from(s.category).where(by(s.category)),
    db.select().from(s.tag).where(by(s.tag)),
    db.select().from(s.task).where(by(s.task)),
    db.select().from(s.subtask).where(by(s.subtask)),
    db.select().from(s.event).where(by(s.event)),
    db.select().from(s.reminder).where(by(s.reminder)),
    db.select().from(s.financeAccount).where(by(s.financeAccount)),
    db.select().from(s.financeTransaction).where(by(s.financeTransaction)),
    db.select().from(s.budget).where(by(s.budget)),
    db.select().from(s.savingsGoal).where(by(s.savingsGoal)),
    db.select().from(s.moodCheckin).where(by(s.moodCheckin)),
    db.select().from(s.waterLog).where(by(s.waterLog)),
    db.select().from(s.journalEntry).where(by(s.journalEntry)),
    db.select().from(s.sentimentResult).where(by(s.sentimentResult)),
    db.select().from(s.selfCareGoal).where(by(s.selfCareGoal)),
    db.select().from(s.favoriteQuote).where(by(s.favoriteQuote)),
    db.select().from(s.favoriteSticker).where(by(s.favoriteSticker)),
    db
      .select({ id: s.customSticker.id, name: s.customSticker.name, mime: s.customSticker.mime, byteSize: s.customSticker.byteSize })
      .from(s.customSticker)
      .where(by(s.customSticker)),
    db.select().from(s.calcHistory).where(by(s.calcHistory)),
  ]);
  const taskTags = tasks.length
    ? await db
        .select({ taskId: s.taskTag.taskId, tagId: s.taskTag.tagId })
        .from(s.taskTag)
        .innerJoin(s.tag, eq(s.tag.id, s.taskTag.tagId))
        .where(eq(s.tag.userId, userId))
    : [];
  return {
    exportedAt: new Date().toISOString(),
    profile,
    preferences, notifications, categories, tags, taskTags, tasks, subtasks, events, reminders,
    accounts, transactions, budgets, savingsGoals, moods, water, journal, sentiments, goals,
    favoriteQuotes, favoriteStickers, customStickers, calculatorHistory,
  };
}

/** Removes all personal content but keeps the account and sign-in. Runs in one transaction. */
export async function deleteAllUserContent(db: Database, userId: string) {
  await db.transaction(async (tx) => {
    // Order matters only where cascades don't apply; most child rows cascade from their parents.
    for (const t of [
      s.sentimentResult, s.journalEntry, s.moodCheckin, s.waterLog, s.selfCareGoal, s.favoriteQuote,
      s.favoriteSticker, s.customSticker, s.calcHistory, s.reminder, s.event, s.subtask, s.task, s.tag,
      s.budget, s.savingsGoal, s.financeTransaction, s.financeAccount, s.category,
    ] as const) {
      await tx.delete(t).where(eq((t as typeof s.task).userId, userId));
    }
  });
  await seedUserDefaults(db, userId);
}

/** Permanently deletes the user; every owned row cascades via foreign keys. */
export async function deleteAccount(db: Database, userId: string) {
  await db.delete(s.user).where(eq(s.user.id, userId));
}
