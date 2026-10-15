import type { Database } from "@/db";
import { category, financeAccount, notificationPreference, userPreference } from "@/db/schema";

export const DEFAULT_FINANCE_CATEGORIES: Array<{ name: string; icon: string; color: string }> = [
  { name: "Food", icon: "🍜", color: "peach" },
  { name: "Groceries", icon: "🧺", color: "sage" },
  { name: "Shopping", icon: "🛍️", color: "blush" },
  { name: "Transport", icon: "🚌", color: "sky" },
  { name: "Education", icon: "📚", color: "lavender" },
  { name: "Bills", icon: "🧾", color: "butter" },
  { name: "Subscriptions", icon: "🔁", color: "lavender" },
  { name: "Entertainment", icon: "🎬", color: "blush" },
  { name: "Health", icon: "🌿", color: "sage" },
  { name: "Savings", icon: "🐷", color: "sky" },
  { name: "Salary", icon: "💼", color: "sage" },
  { name: "Other", icon: "✨", color: "butter" },
];

export const DEFAULT_TASK_CATEGORIES = [
  { name: "Personal", icon: "🌷", color: "blush" },
  { name: "Work", icon: "💼", color: "sky" },
  { name: "Study", icon: "📖", color: "lavender" },
  { name: "Home", icon: "🏡", color: "sage" },
  { name: "Health", icon: "🫖", color: "peach" },
];

export const DEFAULT_EVENT_CATEGORIES = [
  { name: "Birthday", icon: "🎂", color: "blush" },
  { name: "Meeting", icon: "☕", color: "sky" },
  { name: "Class", icon: "✏️", color: "lavender" },
  { name: "Appointment", icon: "🩺", color: "sage" },
  { name: "Self-care", icon: "🛁", color: "peach" },
];

/** Idempotent: safe to call more than once for the same user. */
export async function seedUserDefaults(db: Database, userId: string, currency = "USD") {
  await db.transaction(async (tx) => {
    await tx.insert(userPreference).values({ userId, currency }).onConflictDoNothing();
    await tx.insert(notificationPreference).values({ userId }).onConflictDoNothing();
    const rows = [
      ...DEFAULT_FINANCE_CATEGORIES.map((c) => ({ ...c, kind: "finance", userId })),
      ...DEFAULT_TASK_CATEGORIES.map((c) => ({ ...c, kind: "task", userId })),
      ...DEFAULT_EVENT_CATEGORIES.map((c) => ({ ...c, kind: "event", userId })),
    ];
    await tx.insert(category).values(rows).onConflictDoNothing();
    const existing = await tx.query.financeAccount.findFirst({
      where: (a, { eq }) => eq(a.userId, userId),
    });
    if (!existing) {
      await tx.insert(financeAccount).values({ userId, name: "Everyday", type: "checking", currency });
    }
  });
}
