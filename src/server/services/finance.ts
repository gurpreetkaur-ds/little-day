import { and, asc, desc, eq, gte, ilike, isNull, lte, or, sql, type SQL } from "drizzle-orm";
import type { Database } from "@/db";
import { budget, category, financeAccount, financeTransaction, savingsGoal } from "@/db/schema";
import { monthBounds, shiftMonth } from "@/lib/dates";
import { parseAmount, percentChange, percentOf, summarize } from "@/lib/money";
import { currencyStr, transactionInputSchema, type TransactionInput } from "@/lib/validation";
import { assertOwned, NotFoundError, UserError } from "./common";

export type TransactionRow = typeof financeTransaction.$inferSelect;

function toRow(input: ReturnType<typeof transactionInputSchema.parse>) {
  const parsed = parseAmount(input.amount, input.currency);
  if (!parsed.ok) throw new UserError(parsed.error);
  return {
    type: input.type,
    title: input.title,
    amountMinor: parsed.minor,
    currency: input.currency,
    occurredOn: input.occurredOn,
    categoryId: input.categoryId,
    accountId: input.accountId,
    paymentMethod: input.paymentMethod,
    notes: input.notes,
    icon: input.icon,
    stickers: input.stickers,
    isRecurring: input.isRecurring,
    recurrence: input.isRecurring ? (input.recurrence ?? { freq: "monthly" as const, interval: 1 }) : null,
  };
}

async function checkRefs(db: Database, userId: string, input: { categoryId: string | null; accountId: string | null }) {
  await assertOwned(db, category, input.categoryId, userId, "Category");
  await assertOwned(db, financeAccount, input.accountId, userId, "Account");
}

export async function createTransaction(db: Database, userId: string, raw: TransactionInput) {
  const input = transactionInputSchema.parse(raw);
  await checkRefs(db, userId, input);
  const [row] = await db
    .insert(financeTransaction)
    .values({ ...toRow(input), userId })
    .returning();
  return row;
}

export async function updateTransaction(db: Database, userId: string, id: string, raw: TransactionInput) {
  const input = transactionInputSchema.parse(raw);
  await checkRefs(db, userId, input);
  const [row] = await db
    .update(financeTransaction)
    .set(toRow(input))
    .where(and(eq(financeTransaction.id, id), eq(financeTransaction.userId, userId)))
    .returning();
  if (!row) throw new NotFoundError("Transaction");
  return row;
}

export async function deleteTransaction(db: Database, userId: string, id: string) {
  const res = await db
    .delete(financeTransaction)
    .where(and(eq(financeTransaction.id, id), eq(financeTransaction.userId, userId)))
    .returning({ id: financeTransaction.id });
  if (!res.length) throw new NotFoundError("Transaction");
}

export type TxFilters = {
  month?: string;
  q?: string;
  type?: "income" | "expense";
  categoryId?: string;
  limit?: number;
  offset?: number;
};

export async function listTransactions(db: Database, userId: string, f: TxFilters) {
  const where: SQL[] = [eq(financeTransaction.userId, userId)];
  if (f.month) {
    const { start, end } = monthBounds(f.month);
    where.push(gte(financeTransaction.occurredOn, start), lte(financeTransaction.occurredOn, end));
  }
  if (f.q) {
    const term = `%${f.q.replace(/[%_\\]/g, (c) => `\\${c}`)}%`;
    where.push(or(ilike(financeTransaction.title, term), ilike(financeTransaction.notes, term))!);
  }
  if (f.type) where.push(eq(financeTransaction.type, f.type));
  if (f.categoryId) where.push(eq(financeTransaction.categoryId, f.categoryId));
  const limit = Math.min(f.limit ?? 30, 100);
  const rows = await db
    .select()
    .from(financeTransaction)
    .where(and(...where))
    .orderBy(desc(financeTransaction.occurredOn), desc(financeTransaction.createdAt))
    .limit(limit + 1)
    .offset(f.offset ?? 0);
  return { rows: rows.slice(0, limit), hasMore: rows.length > limit };
}

async function monthRows(db: Database, userId: string, month: string, currency: string) {
  const { start, end } = monthBounds(month);
  return db
    .select({
      type: financeTransaction.type,
      amountMinor: financeTransaction.amountMinor,
      categoryId: financeTransaction.categoryId,
    })
    .from(financeTransaction)
    .where(
      and(
        eq(financeTransaction.userId, userId),
        eq(financeTransaction.currency, currency),
        gte(financeTransaction.occurredOn, start),
        lte(financeTransaction.occurredOn, end),
      ),
    );
}

/**
 * Monthly overview in one currency. Transactions in other currencies are counted separately
 * (no FX conversion — we never guess exchange rates).
 */
export async function financeOverview(db: Database, userId: string, month: string, currency: string) {
  const [rows, prevRows, cats, budgets, others, carried] = await Promise.all([
    monthRows(db, userId, month, currency),
    monthRows(db, userId, shiftMonth(month, -1), currency),
    db.select().from(category).where(and(eq(category.userId, userId), eq(category.kind, "finance"))).orderBy(asc(category.name)),
    db.select().from(budget).where(and(eq(budget.userId, userId), eq(budget.currency, currency))),
    db
      .select({ currency: financeTransaction.currency, n: sql<number>`count(*)` })
      .from(financeTransaction)
      .where(
        and(
          eq(financeTransaction.userId, userId),
          sql`${financeTransaction.currency} <> ${currency}`,
          gte(financeTransaction.occurredOn, monthBounds(month).start),
          lte(financeTransaction.occurredOn, monthBounds(month).end),
        ),
      )
      .groupBy(financeTransaction.currency),
    carriedInto(db, userId, month, currency),
  ]);
  const summary = summarize(rows);
  const prev = summarize(prevRows);

  const spendByCat = new Map<string | null, number>();
  const earnByCat = new Map<string | null, { amountMinor: number; count: number }>();
  for (const r of rows) {
    if (r.type === "income") {
      const e = earnByCat.get(r.categoryId) ?? { amountMinor: 0, count: 0 };
      earnByCat.set(r.categoryId, { amountMinor: e.amountMinor + r.amountMinor, count: e.count + 1 });
      continue;
    }
    spendByCat.set(r.categoryId, (spendByCat.get(r.categoryId) ?? 0) + r.amountMinor);
  }
  const catById = new Map(cats.map((c) => [c.id, c]));
  const incomeByCategory = [...earnByCat.entries()]
    .map(([id, v]) => ({
      categoryId: id,
      name: id ? (catById.get(id)?.name ?? "Other") : "Other income",
      icon: id ? (catById.get(id)?.icon ?? null) : null,
      color: id ? (catById.get(id)?.color ?? "sage") : "sage",
      amountMinor: v.amountMinor,
      count: v.count,
      share: percentOf(v.amountMinor, summary.incomeMinor) ?? 0,
    }))
    .sort((a, b) => b.amountMinor - a.amountMinor);
  const byCategory = [...spendByCat.entries()]
    .map(([id, amountMinor]) => ({
      categoryId: id,
      name: id ? (catById.get(id)?.name ?? "Other") : "Uncategorised",
      icon: id ? (catById.get(id)?.icon ?? null) : null,
      color: id ? (catById.get(id)?.color ?? "stone") : "stone",
      amountMinor,
      share: percentOf(amountMinor, summary.expenseMinor) ?? 0,
    }))
    .sort((a, b) => b.amountMinor - a.amountMinor);

  const overall = budgets.find((b) => b.categoryId === null) ?? null;
  const budgetStatus = budgets
    .filter((b) => b.categoryId !== null)
    .map((b) => {
      const spent = spendByCat.get(b.categoryId) ?? 0;
      const cat = catById.get(b.categoryId!);
      return {
        id: b.id,
        categoryId: b.categoryId,
        name: cat?.name ?? "Category",
        icon: cat?.icon ?? null,
        limitMinor: b.amountMinor,
        spentMinor: spent,
        utilization: percentOf(spent, b.amountMinor) ?? 0,
      };
    })
    .sort((a, b) => b.utilization - a.utilization);

  return {
    month,
    currency,
    ...summary,
    previous: prev,
    expenseChange: percentChange(summary.expenseMinor, prev.expenseMinor),
    incomeChange: percentChange(summary.incomeMinor, prev.incomeMinor),
    byCategory,
    incomeByCategory,
    overallBudget: overall
      ? {
          id: overall.id,
          limitMinor: overall.amountMinor,
          remainingMinor: overall.amountMinor - summary.expenseMinor,
          utilization: percentOf(summary.expenseMinor, overall.amountMinor) ?? 0,
        }
      : null,
    budgetStatus,
    categories: cats,
    otherCurrencies: others.map((o) => ({ currency: o.currency, count: Number(o.n) })),
    /** Everything saved (income − expenses) in all months before this one — rolls into this month. */
    carriedInMinor: carried,
    /** carriedIn + this month's net — what rolls into next month. */
    closingMinor: carried + summary.netMinor,
    transactionCount: rows.length + others.reduce((n, o) => n + Number(o.n), 0),
  };
}

/** Cumulative net (income − expenses) of every transaction before `month`, in one currency. */
export async function carriedInto(db: Database, userId: string, month: string, currency: string) {
  const [r] = await db
    .select({
      net: sql<string>`coalesce(sum(case when ${financeTransaction.type} = 'income' then ${financeTransaction.amountMinor} else -${financeTransaction.amountMinor} end), 0)`,
    })
    .from(financeTransaction)
    .where(
      and(
        eq(financeTransaction.userId, userId),
        eq(financeTransaction.currency, currency),
        sql`${financeTransaction.occurredOn} < ${monthBounds(month).start}`,
      ),
    );
  return Number(r.net);
}

export async function monthlyTrend(db: Database, userId: string, endMonth: string, currency: string, months = 6) {
  const startMonth = shiftMonth(endMonth, -(months - 1));
  const rows = await db
    .select({
      month: sql<string>`to_char(${financeTransaction.occurredOn}, 'YYYY-MM')`,
      type: financeTransaction.type,
      total: sql<string>`sum(${financeTransaction.amountMinor})`,
    })
    .from(financeTransaction)
    .where(
      and(
        eq(financeTransaction.userId, userId),
        eq(financeTransaction.currency, currency),
        gte(financeTransaction.occurredOn, `${startMonth}-01`),
        lte(financeTransaction.occurredOn, monthBounds(endMonth).end),
      ),
    )
    .groupBy(sql`1`, financeTransaction.type);
  return Array.from({ length: months }, (_, i) => {
    const m = shiftMonth(startMonth, i);
    const income = Number(rows.find((r) => r.month === m && r.type === "income")?.total ?? 0);
    const expense = Number(rows.find((r) => r.month === m && r.type === "expense")?.total ?? 0);
    return { month: m, incomeMinor: income, expenseMinor: expense, netMinor: income - expense };
  });
}

/**
 * Month-by-month history (newest first) in one currency: income, expenses, net, how many
 * transactions and the month's biggest income source. Months with no activity are kept so the
 * timeline has no gaps.
 */
export async function monthlyHistory(db: Database, userId: string, endMonth: string, currency: string, months = 12) {
  const startMonth = shiftMonth(endMonth, -(months - 1));
  const range = and(
    eq(financeTransaction.userId, userId),
    eq(financeTransaction.currency, currency),
    gte(financeTransaction.occurredOn, `${startMonth}-01`),
    lte(financeTransaction.occurredOn, monthBounds(endMonth).end),
  );
  const monthExpr = sql<string>`to_char(${financeTransaction.occurredOn}, 'YYYY-MM')`;
  const [totals, sources] = await Promise.all([
    db
      .select({ month: monthExpr, type: financeTransaction.type, total: sql<string>`sum(${financeTransaction.amountMinor})`, n: sql<number>`count(*)` })
      .from(financeTransaction)
      .where(range)
      .groupBy(sql`1`, financeTransaction.type),
    db
      .select({ month: monthExpr, categoryId: financeTransaction.categoryId, name: category.name, icon: category.icon, total: sql<string>`sum(${financeTransaction.amountMinor})` })
      .from(financeTransaction)
      .leftJoin(category, eq(category.id, financeTransaction.categoryId))
      .where(and(range, eq(financeTransaction.type, "income")))
      .groupBy(sql`1`, financeTransaction.categoryId, category.name, category.icon),
  ]);
  return Array.from({ length: months }, (_, i) => {
    const m = shiftMonth(endMonth, -i);
    const inc = totals.find((r) => r.month === m && r.type === "income");
    const exp = totals.find((r) => r.month === m && r.type === "expense");
    const incomeMinor = Number(inc?.total ?? 0);
    const expenseMinor = Number(exp?.total ?? 0);
    const top = sources.filter((s) => s.month === m).sort((a, b) => Number(b.total) - Number(a.total))[0];
    return {
      month: m,
      incomeMinor,
      expenseMinor,
      netMinor: incomeMinor - expenseMinor,
      incomeCount: Number(inc?.n ?? 0),
      expenseCount: Number(exp?.n ?? 0),
      topIncome: top ? { name: top.name ?? "Other income", icon: top.icon ?? null, amountMinor: Number(top.total) } : null,
    };
  });
}

export async function spendingOnDay(db: Database, userId: string, day: string, currency: string) {
  const [r] = await db
    .select({ total: sql<string>`coalesce(sum(${financeTransaction.amountMinor}), 0)`, n: sql<number>`count(*)` })
    .from(financeTransaction)
    .where(
      and(
        eq(financeTransaction.userId, userId),
        eq(financeTransaction.type, "expense"),
        eq(financeTransaction.currency, currency),
        eq(financeTransaction.occurredOn, day),
      ),
    );
  return { totalMinor: Number(r.total), count: Number(r.n) };
}

/** Upserts or clears (amount empty) a monthly budget. categoryId null = overall budget. */
export async function setBudget(db: Database, userId: string, categoryId: string | null, amount: string, currencyRaw: string) {
  const currency = currencyStr.parse(currencyRaw);
  await assertOwned(db, category, categoryId, userId, "Category");
  const scope = and(eq(budget.userId, userId), categoryId ? eq(budget.categoryId, categoryId) : isNull(budget.categoryId));
  if (!amount.trim()) {
    await db.delete(budget).where(scope);
    return;
  }
  const parsed = parseAmount(amount, currency);
  if (!parsed.ok) throw new UserError(parsed.error);
  await db.transaction(async (tx) => {
    const [existing] = await tx.select({ id: budget.id }).from(budget).where(scope);
    if (existing) await tx.update(budget).set({ amountMinor: parsed.minor, currency }).where(eq(budget.id, existing.id));
    else await tx.insert(budget).values({ userId, categoryId, amountMinor: parsed.minor, currency });
  });
}

/** Returns a warning if this expense pushed a budget to ≥80% or over. */
export async function budgetWarningFor(db: Database, userId: string, tx: TransactionRow) {
  if (tx.type !== "expense") return null;
  const ov = await financeOverview(db, userId, tx.occurredOn.slice(0, 7), tx.currency);
  const cat = ov.budgetStatus.find((b) => b.categoryId === tx.categoryId);
  if (cat && cat.utilization >= 100) return `You've gone past your ${cat.name} budget this month. That's okay — maybe check in on it.`;
  if (cat && cat.utilization >= 80) return `Heads up: ${cat.name} is at ${cat.utilization}% of its budget.`;
  if (ov.overallBudget && ov.overallBudget.utilization >= 100) return "You've reached this month's overall budget.";
  if (ov.overallBudget && ov.overallBudget.utilization >= 80) return `You've used ${ov.overallBudget.utilization}% of this month's budget.`;
  return null;
}

/* ---------------- Accounts ---------------- */

export async function listAccounts(db: Database, userId: string) {
  const accounts = await db
    .select()
    .from(financeAccount)
    .where(and(eq(financeAccount.userId, userId), isNull(financeAccount.archivedAt)))
    .orderBy(asc(financeAccount.createdAt));
  const sums = await db
    .select({
      accountId: financeTransaction.accountId,
      net: sql<string>`sum(case when ${financeTransaction.type} = 'income' then ${financeTransaction.amountMinor} else -${financeTransaction.amountMinor} end)`,
    })
    .from(financeTransaction)
    .where(eq(financeTransaction.userId, userId))
    .groupBy(financeTransaction.accountId);
  return accounts.map((a) => {
    const net = Number(sums.find((s) => s.accountId === a.id)?.net ?? 0);
    return { ...a, balanceMinor: a.openingBalanceMinor + net };
  });
}

export async function upsertAccount(
  db: Database,
  userId: string,
  input: { id?: string; name: string; type: string; currency: string; openingBalance: string },
) {
  const name = input.name.trim().slice(0, 60);
  if (!name) throw new UserError("Give the account a name");
  const currency = currencyStr.parse(input.currency);
  const type = ["cash", "checking", "savings", "credit", "other"].includes(input.type) ? input.type : "other";
  let opening = 0;
  const raw = input.openingBalance.trim();
  if (raw && raw !== "0") {
    const negative = raw.startsWith("-");
    const parsed = parseAmount(raw.replace(/^-/, ""), currency);
    if (!parsed.ok) throw new UserError(parsed.error);
    opening = negative ? -parsed.minor : parsed.minor;
  }
  if (input.id) {
    const res = await db
      .update(financeAccount)
      .set({ name, type, currency, openingBalanceMinor: opening })
      .where(and(eq(financeAccount.id, input.id), eq(financeAccount.userId, userId)))
      .returning({ id: financeAccount.id });
    if (!res.length) throw new NotFoundError("Account");
    return input.id;
  }
  const [row] = await db
    .insert(financeAccount)
    .values({ userId, name, type, currency, openingBalanceMinor: opening })
    .returning({ id: financeAccount.id });
  return row.id;
}

export async function archiveAccount(db: Database, userId: string, id: string) {
  const res = await db
    .update(financeAccount)
    .set({ archivedAt: new Date() })
    .where(and(eq(financeAccount.id, id), eq(financeAccount.userId, userId)))
    .returning({ id: financeAccount.id });
  if (!res.length) throw new NotFoundError("Account");
}

/* ---------------- Savings goals ---------------- */

export async function listSavingsGoals(db: Database, userId: string) {
  return db.select().from(savingsGoal).where(eq(savingsGoal.userId, userId)).orderBy(asc(savingsGoal.createdAt));
}

export async function upsertSavingsGoal(
  db: Database,
  userId: string,
  input: { id?: string; name: string; icon?: string | null; target: string; saved: string; currency: string },
) {
  const currency = currencyStr.parse(input.currency);
  const name = input.name.trim().slice(0, 60);
  if (!name) throw new UserError("Name your savings goal");
  const target = parseAmount(input.target, currency);
  if (!target.ok) throw new UserError(target.error);
  let saved = 0;
  if (input.saved.trim() && input.saved.trim() !== "0") {
    const s = parseAmount(input.saved, currency);
    if (!s.ok) throw new UserError(s.error);
    saved = s.minor;
  }
  const values = { name, icon: input.icon || null, targetMinor: target.minor, savedMinor: saved, currency };
  if (input.id) {
    const res = await db
      .update(savingsGoal)
      .set(values)
      .where(and(eq(savingsGoal.id, input.id), eq(savingsGoal.userId, userId)))
      .returning({ id: savingsGoal.id });
    if (!res.length) throw new NotFoundError("Savings goal");
    return;
  }
  await db.insert(savingsGoal).values({ ...values, userId });
}

export async function deleteSavingsGoal(db: Database, userId: string, id: string) {
  await db.delete(savingsGoal).where(and(eq(savingsGoal.id, id), eq(savingsGoal.userId, userId)));
}

/* ---------------- Categories ---------------- */

export async function createCategory(db: Database, userId: string, kind: "task" | "finance" | "event", name: string, icon?: string | null, color?: string | null) {
  const clean = name.trim().slice(0, 40);
  if (!clean) throw new UserError("Name the category");
  const [row] = await db
    .insert(category)
    .values({ userId, kind, name: clean, icon: icon || null, color: color || "stone" })
    .onConflictDoNothing()
    .returning({ id: category.id });
  if (!row) throw new UserError("You already have a category with that name");
  return row.id;
}

export async function listCategories(db: Database, userId: string, kind?: "task" | "finance" | "event") {
  return db
    .select()
    .from(category)
    .where(and(eq(category.userId, userId), kind ? eq(category.kind, kind) : undefined))
    .orderBy(asc(category.name));
}

export async function deleteCategory(db: Database, userId: string, id: string) {
  await db.delete(category).where(and(eq(category.id, id), eq(category.userId, userId)));
}

/* ---------------- CSV export ---------------- */

function csvCell(v: unknown, numeric = false): string {
  let s = v === null || v === undefined ? "" : String(v);
  // Neutralise spreadsheet formula injection in text fields.
  if (!numeric && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export async function transactionsCsv(db: Database, userId: string, month?: string) {
  const where: SQL[] = [eq(financeTransaction.userId, userId)];
  if (month) {
    const { start, end } = monthBounds(month);
    where.push(gte(financeTransaction.occurredOn, start), lte(financeTransaction.occurredOn, end));
  }
  const rows = await db
    .select({ tx: financeTransaction, categoryName: category.name, accountName: financeAccount.name })
    .from(financeTransaction)
    .leftJoin(category, eq(category.id, financeTransaction.categoryId))
    .leftJoin(financeAccount, eq(financeAccount.id, financeTransaction.accountId))
    .where(and(...where))
    .orderBy(asc(financeTransaction.occurredOn));
  const { minorToDecimalString } = await import("@/lib/money");
  const header = ["date", "type", "title", "amount", "currency", "category", "account", "payment_method", "recurring", "notes"];
  const lines = rows.map(({ tx, categoryName, accountName }) =>
    [
      tx.occurredOn,
      tx.type,
      tx.title,
      (tx.type === "expense" ? "-" : "") + minorToDecimalString(tx.amountMinor, tx.currency),
      tx.currency,
      categoryName,
      accountName,
      tx.paymentMethod,
      tx.isRecurring ? "yes" : "no",
      tx.notes,
    ]
      .map((v, i) => csvCell(v, i === 3))
      .join(","),
  );
  return [header.join(","), ...lines].join("\r\n") + "\r\n";
}
