"use server";

import { z } from "zod";
import type { TransactionInput } from "@/lib/validation";
import * as finance from "@/server/services/finance";
import { getNotificationPrefs } from "@/server/services/preferences";
import { run } from "./run";

const id = z.string().min(1).max(64);

export async function createTransactionAction(input: TransactionInput) {
  return run(async (userId, db) => {
    const row = await finance.createTransaction(db, userId, input);
    const notif = await getNotificationPrefs(db, userId);
    const warning = notif.budgetWarnings ? await finance.budgetWarningFor(db, userId, row) : null;
    return { id: row.id, warning };
  });
}

export async function updateTransactionAction(txId: string, input: TransactionInput) {
  return run(async (userId, db) => {
    const row = await finance.updateTransaction(db, userId, id.parse(txId), input);
    return { id: row.id };
  });
}

export async function deleteTransactionAction(txId: string) {
  return run((userId, db) => finance.deleteTransaction(db, userId, id.parse(txId)));
}

export async function setBudgetAction(categoryId: string | null, amount: string, currency: string) {
  return run((userId, db) =>
    finance.setBudget(db, userId, categoryId ? id.parse(categoryId) : null, z.string().max(32).parse(amount), currency),
  );
}

const accountSchema = z.object({
  id: id.optional(),
  name: z.string().max(60),
  type: z.string().max(20),
  currency: z.string().max(3),
  openingBalance: z.string().max(32),
});
export async function upsertAccountAction(input: z.input<typeof accountSchema>) {
  return run((userId, db) => finance.upsertAccount(db, userId, accountSchema.parse(input)));
}

export async function archiveAccountAction(accountId: string) {
  return run((userId, db) => finance.archiveAccount(db, userId, id.parse(accountId)));
}

const goalSchema = z.object({
  id: id.optional(),
  name: z.string().max(60),
  icon: z.string().max(16).nullable().optional(),
  target: z.string().max(32),
  saved: z.string().max(32),
  currency: z.string().max(3),
});
export async function upsertSavingsGoalAction(input: z.input<typeof goalSchema>) {
  return run((userId, db) => finance.upsertSavingsGoal(db, userId, goalSchema.parse(input)));
}

export async function deleteSavingsGoalAction(goalId: string) {
  return run((userId, db) => finance.deleteSavingsGoal(db, userId, id.parse(goalId)));
}

export async function createCategoryAction(kind: "task" | "finance" | "event", name: string, icon?: string | null, color?: string | null) {
  return run((userId, db) =>
    finance.createCategory(db, userId, z.enum(["task", "finance", "event"]).parse(kind), z.string().max(40).parse(name), icon, color),
  );
}

export async function deleteCategoryAction(categoryId: string) {
  return run((userId, db) => finance.deleteCategory(db, userId, id.parse(categoryId)));
}
