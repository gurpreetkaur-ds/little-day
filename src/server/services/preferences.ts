import { eq } from "drizzle-orm";
import { z } from "zod";
import type { Database } from "@/db";
import * as s from "@/db/schema";
import { currencyStr, timeZoneStr } from "@/lib/validation";
import { seedUserDefaults } from "./onboarding";

export const PALETTES = {
  blush: { label: "Blush", accent: "oklch(0.72 0.11 10)" },
  lavender: { label: "Lavender", accent: "oklch(0.66 0.11 300)" },
  sage: { label: "Sage", accent: "oklch(0.64 0.08 150)" },
  sky: { label: "Muted blue", accent: "oklch(0.64 0.08 245)" },
  butter: { label: "Butter", accent: "oklch(0.72 0.11 75)" },
} as const;
export type PaletteKey = keyof typeof PALETTES;

export const preferencesSchema = z.object({
  palette: z.enum(Object.keys(PALETTES) as [PaletteKey, ...PaletteKey[]]).optional(),
  colorMode: z.enum(["system", "light", "dark"]).optional(),
  currency: currencyStr.optional(),
  timeZone: timeZoneStr.optional(),
  weekStartsOn: z.union([z.literal(0), z.literal(1), z.literal(6)]).optional(),
  waterGoal: z.number().int().min(1).max(20).optional(),
  moodTrendsEnabled: z.boolean().optional(),
  saveCalculatorHistory: z.boolean().optional(),
});

export const notificationSchema = z.object({
  enabled: z.boolean().optional(),
  taskReminders: z.boolean().optional(),
  eventReminders: z.boolean().optional(),
  dailyQuote: z.boolean().optional(),
  dailyQuoteTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional(),
  breakReminders: z.boolean().optional(),
  breakIntervalMinutes: z.number().int().min(15).max(180).optional(),
  budgetWarnings: z.boolean().optional(),
  taskNudges: z.boolean().optional(),
  nudgeEveryHours: z.number().int().min(1).max(6).optional(),
  nudgeStart: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional(),
  nudgeEnd: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional(),
  nudgeUpcoming: z.boolean().optional(),
  nudgePending: z.boolean().optional(),
  nudgeOverdue: z.boolean().optional(),
});

export type Preferences = typeof s.userPreference.$inferSelect;
export type NotificationPrefs = typeof s.notificationPreference.$inferSelect;

export async function getPreferences(db: Database, userId: string): Promise<Preferences> {
  let [p] = await db.select().from(s.userPreference).where(eq(s.userPreference.userId, userId));
  if (!p) {
    await seedUserDefaults(db, userId);
    [p] = await db.select().from(s.userPreference).where(eq(s.userPreference.userId, userId));
  }
  return p;
}

export async function getNotificationPrefs(db: Database, userId: string): Promise<NotificationPrefs> {
  let [p] = await db.select().from(s.notificationPreference).where(eq(s.notificationPreference.userId, userId));
  if (!p) {
    await db.insert(s.notificationPreference).values({ userId }).onConflictDoNothing();
    [p] = await db.select().from(s.notificationPreference).where(eq(s.notificationPreference.userId, userId));
  }
  return p;
}

export async function updatePreferences(db: Database, userId: string, raw: z.input<typeof preferencesSchema>) {
  const input = preferencesSchema.parse(raw);
  await getPreferences(db, userId);
  await db.update(s.userPreference).set(input).where(eq(s.userPreference.userId, userId));
}

export async function updateNotificationPrefs(db: Database, userId: string, raw: z.input<typeof notificationSchema>) {
  const input = notificationSchema.parse(raw);
  await getNotificationPrefs(db, userId);
  await db.update(s.notificationPreference).set(input).where(eq(s.notificationPreference.userId, userId));
}

/** AI consent is explicit and timestamped; turning it off clears the consent time. */
export async function setAiConsent(db: Database, userId: string, enabled: boolean) {
  await getPreferences(db, userId);
  await db
    .update(s.userPreference)
    .set({ aiEnabled: enabled, aiConsentAt: enabled ? new Date() : null })
    .where(eq(s.userPreference.userId, userId));
}
