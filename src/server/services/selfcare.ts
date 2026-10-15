import { and, asc, desc, eq, gte, sql } from "drizzle-orm";
import type { Database } from "@/db";
import {
  calcHistory,
  customSticker,
  favoriteQuote,
  favoriteSticker,
  journalEntry,
  moodCheckin,
  selfCareGoal,
  sentimentResult,
  waterLog,
} from "@/db/schema";
import { addDays } from "@/lib/dates";
import { QUOTES_BY_ID } from "@/lib/quotes";
import type { SentimentAnalysis } from "@/lib/sentiment/types";
import { isValidStickerRef } from "@/lib/stickers";
import { journalInputSchema } from "@/lib/validation";
import { NotFoundError, UserError } from "./common";
import type { z } from "zod";

/* ---------------- Water ---------------- */

export async function getWater(db: Database, userId: string, day: string) {
  const [r] = await db
    .select({ glasses: waterLog.glasses })
    .from(waterLog)
    .where(and(eq(waterLog.userId, userId), eq(waterLog.day, day)));
  return r?.glasses ?? 0;
}

export async function setWater(db: Database, userId: string, day: string, glasses: number) {
  const g = Math.max(0, Math.min(30, Math.round(glasses)));
  await db
    .insert(waterLog)
    .values({ userId, day, glasses: g })
    .onConflictDoUpdate({ target: [waterLog.userId, waterLog.day], set: { glasses: g } });
  return g;
}

/* ---------------- Mood ---------------- */

export async function upsertMood(
  db: Database,
  userId: string,
  day: string,
  input: { mood: number; energy?: number | null; sleepHours?: number | null },
) {
  const mood = Math.round(input.mood);
  if (mood < 1 || mood > 5) throw new UserError("Pick a mood from 1 to 5");
  const energy = input.energy ? Math.max(1, Math.min(5, Math.round(input.energy))) : null;
  const sleep = input.sleepHours === null || input.sleepHours === undefined ? null : Math.max(0, Math.min(24, Math.round(input.sleepHours * 2) / 2));
  await db
    .insert(moodCheckin)
    .values({ userId, day, mood, energy, sleepHours: sleep })
    .onConflictDoUpdate({ target: [moodCheckin.userId, moodCheckin.day], set: { mood, energy, sleepHours: sleep } });
}

export async function getMood(db: Database, userId: string, day: string) {
  const [r] = await db.select().from(moodCheckin).where(and(eq(moodCheckin.userId, userId), eq(moodCheckin.day, day)));
  return r ?? null;
}

export async function moodTrend(db: Database, userId: string, today: string, days = 30) {
  const since = addDays(today, -(days - 1));
  const rows = await db
    .select({ day: moodCheckin.day, mood: moodCheckin.mood, energy: moodCheckin.energy, sleepHours: moodCheckin.sleepHours })
    .from(moodCheckin)
    .where(and(eq(moodCheckin.userId, userId), gte(moodCheckin.day, since)))
    .orderBy(asc(moodCheckin.day));
  const sentiments = await db
    .select({ label: sentimentResult.label, n: sql<number>`count(*)` })
    .from(sentimentResult)
    .where(and(eq(sentimentResult.userId, userId), gte(sentimentResult.createdAt, new Date(`${since}T00:00:00Z`))))
    .groupBy(sentimentResult.label);
  return { days: rows, sentiments: sentiments.map((s) => ({ label: s.label, count: Number(s.n) })) };
}

/* ---------------- Journal / gratitude / wins ---------------- */

export async function listJournal(db: Database, userId: string, kind?: string, limit = 30, offset = 0) {
  const rows = await db
    .select()
    .from(journalEntry)
    .where(and(eq(journalEntry.userId, userId), kind ? eq(journalEntry.kind, kind) : undefined))
    .orderBy(desc(journalEntry.createdAt))
    .limit(Math.min(limit, 100) + 1)
    .offset(offset);
  return { rows: rows.slice(0, limit), hasMore: rows.length > limit };
}

export async function upsertJournal(db: Database, userId: string, raw: z.input<typeof journalInputSchema>, id?: string) {
  const input = journalInputSchema.parse(raw);
  if (id) {
    const res = await db
      .update(journalEntry)
      .set(input)
      .where(and(eq(journalEntry.id, id), eq(journalEntry.userId, userId)))
      .returning({ id: journalEntry.id });
    if (!res.length) throw new NotFoundError("Entry");
    return id;
  }
  const [row] = await db.insert(journalEntry).values({ ...input, userId }).returning({ id: journalEntry.id });
  return row.id;
}

export async function deleteJournal(db: Database, userId: string, id: string) {
  const res = await db
    .delete(journalEntry)
    .where(and(eq(journalEntry.id, id), eq(journalEntry.userId, userId)))
    .returning({ id: journalEntry.id });
  if (!res.length) throw new NotFoundError("Entry");
}

/* ---------------- Sentiment history (labels only, never text) ---------------- */

export async function saveSentiment(db: Database, userId: string, result: SentimentAnalysis, journalEntryId: string | null) {
  await db.insert(sentimentResult).values({
    userId,
    journalEntryId,
    label: result.label,
    confidence: result.confidence,
    source: result.source,
  });
}

export async function listSentiment(db: Database, userId: string, limit = 20) {
  return db
    .select()
    .from(sentimentResult)
    .where(eq(sentimentResult.userId, userId))
    .orderBy(desc(sentimentResult.createdAt))
    .limit(limit);
}

export async function deleteSentimentHistory(db: Database, userId: string) {
  await db.delete(sentimentResult).where(eq(sentimentResult.userId, userId));
}

export async function deleteAllJournal(db: Database, userId: string) {
  await db.transaction(async (tx) => {
    await tx.delete(sentimentResult).where(eq(sentimentResult.userId, userId));
    await tx.delete(journalEntry).where(eq(journalEntry.userId, userId));
  });
}

/* ---------------- Self-care goals ---------------- */

export async function listGoals(db: Database, userId: string) {
  return db.select().from(selfCareGoal).where(eq(selfCareGoal.userId, userId)).orderBy(asc(selfCareGoal.createdAt));
}

export async function addGoal(db: Database, userId: string, title: string, icon?: string | null) {
  const t = title.trim().slice(0, 80);
  if (!t) throw new UserError("Name your self-care goal");
  await db.insert(selfCareGoal).values({ userId, title: t, icon: icon || null });
}

export async function toggleGoal(db: Database, userId: string, id: string, day: string, done: boolean) {
  const res = await db
    .update(selfCareGoal)
    .set({ lastDoneOn: done ? day : null })
    .where(and(eq(selfCareGoal.id, id), eq(selfCareGoal.userId, userId)))
    .returning({ id: selfCareGoal.id });
  if (!res.length) throw new NotFoundError("Goal");
}

export async function deleteGoal(db: Database, userId: string, id: string) {
  await db.delete(selfCareGoal).where(and(eq(selfCareGoal.id, id), eq(selfCareGoal.userId, userId)));
}

/* ---------------- Favourites ---------------- */

export async function listFavoriteQuotes(db: Database, userId: string) {
  const rows = await db.select().from(favoriteQuote).where(eq(favoriteQuote.userId, userId)).orderBy(desc(favoriteQuote.createdAt));
  return rows.map((r) => r.quoteId).filter((id) => QUOTES_BY_ID.has(id));
}

export async function setFavoriteQuote(db: Database, userId: string, quoteId: string, fav: boolean) {
  if (!QUOTES_BY_ID.has(quoteId)) throw new NotFoundError("Quote");
  if (fav) await db.insert(favoriteQuote).values({ userId, quoteId }).onConflictDoNothing();
  else await db.delete(favoriteQuote).where(and(eq(favoriteQuote.userId, userId), eq(favoriteQuote.quoteId, quoteId)));
}

export async function listFavoriteStickers(db: Database, userId: string) {
  const rows = await db.select({ ref: favoriteSticker.ref }).from(favoriteSticker).where(eq(favoriteSticker.userId, userId));
  return rows.map((r) => r.ref);
}

export async function setFavoriteSticker(db: Database, userId: string, ref: string, fav: boolean) {
  if (!isValidStickerRef(ref)) throw new UserError("Unknown sticker");
  if (fav) await db.insert(favoriteSticker).values({ userId, ref }).onConflictDoNothing();
  else await db.delete(favoriteSticker).where(and(eq(favoriteSticker.userId, userId), eq(favoriteSticker.ref, ref)));
}

/* ---------------- Custom stickers (private uploads) ---------------- */

export const STICKER_MAX_BYTES = 512 * 1024;
export const STICKER_MAX_PER_USER = 60;

/** Detects image type from magic bytes — the client-supplied MIME type is never trusted. SVG is rejected (scriptable). */
export function sniffImageType(buf: Buffer): "image/png" | "image/jpeg" | "image/webp" | "image/gif" | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0x89 && buf.subarray(1, 4).toString("ascii") === "PNG") return "image/png";
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP") return "image/webp";
  if (buf.subarray(0, 6).toString("ascii") === "GIF87a" || buf.subarray(0, 6).toString("ascii") === "GIF89a") return "image/gif";
  return null;
}

export async function addCustomSticker(db: Database, userId: string, name: string, data: Buffer) {
  if (data.length === 0) throw new UserError("That file is empty");
  if (data.length > STICKER_MAX_BYTES) throw new UserError("Stickers must be 512 KB or smaller");
  const mime = sniffImageType(data);
  if (!mime) throw new UserError("Use a PNG, JPEG, WebP or GIF image");
  const [{ n }] = await db.select({ n: sql<number>`count(*)` }).from(customSticker).where(eq(customSticker.userId, userId));
  if (Number(n) >= STICKER_MAX_PER_USER) throw new UserError("You've reached the custom sticker limit");
  const clean = name.replace(/\.[a-z0-9]+$/i, "").replace(/[^\p{L}\p{N} _-]/gu, "").trim().slice(0, 40) || "Sticker";
  const [row] = await db
    .insert(customSticker)
    .values({ userId, name: clean, mime, byteSize: data.length, data })
    .returning({ id: customSticker.id });
  return row.id;
}

export async function listCustomStickers(db: Database, userId: string) {
  return db
    .select({ id: customSticker.id, name: customSticker.name })
    .from(customSticker)
    .where(eq(customSticker.userId, userId))
    .orderBy(desc(customSticker.createdAt));
}

export async function getCustomStickerData(db: Database, userId: string, id: string) {
  const [r] = await db
    .select({ data: customSticker.data, mime: customSticker.mime })
    .from(customSticker)
    .where(and(eq(customSticker.id, id), eq(customSticker.userId, userId)));
  return r ?? null;
}

export async function deleteCustomSticker(db: Database, userId: string, id: string) {
  await db.transaction(async (tx) => {
    await tx.delete(favoriteSticker).where(and(eq(favoriteSticker.userId, userId), eq(favoriteSticker.ref, `custom:${id}`)));
    await tx.delete(customSticker).where(and(eq(customSticker.id, id), eq(customSticker.userId, userId)));
  });
}

/* ---------------- Calculator history ---------------- */

export async function addCalcHistory(db: Database, userId: string, expression: string, result: string) {
  await db.insert(calcHistory).values({ userId, expression: expression.slice(0, 300), result: result.slice(0, 64) });
}

export async function listCalcHistory(db: Database, userId: string, limit = 25) {
  return db
    .select()
    .from(calcHistory)
    .where(eq(calcHistory.userId, userId))
    .orderBy(desc(calcHistory.createdAt))
    .limit(limit);
}

export async function clearCalcHistory(db: Database, userId: string) {
  await db.delete(calcHistory).where(eq(calcHistory.userId, userId));
}
