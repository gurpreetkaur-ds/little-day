"use server";

import { z } from "zod";
import { todayInTz } from "@/lib/dates";
import { evaluate } from "@/lib/calculator";
import { journalInputSchema } from "@/lib/validation";
import { getPreferences } from "@/server/services/preferences";
import * as selfcare from "@/server/services/selfcare";
import { run } from "./run";

const id = z.string().min(1).max(64);

async function today(db: Parameters<Parameters<typeof run>[0]>[1], userId: string) {
  return todayInTz((await getPreferences(db, userId)).timeZone);
}

export async function setWaterAction(glasses: number) {
  return run(async (userId, db) => selfcare.setWater(db, userId, await today(db, userId), z.number().int().parse(glasses)));
}

export async function saveMoodAction(input: { mood: number; energy?: number | null; sleepHours?: number | null }) {
  return run(async (userId, db) => {
    const parsed = z
      .object({ mood: z.number().int().min(1).max(5), energy: z.number().int().min(1).max(5).nullable().optional(), sleepHours: z.number().min(0).max(24).nullable().optional() })
      .parse(input);
    return selfcare.upsertMood(db, userId, await today(db, userId), parsed);
  });
}

export async function saveJournalAction(input: z.input<typeof journalInputSchema>, entryId?: string) {
  return run((userId, db) => selfcare.upsertJournal(db, userId, input, entryId ? id.parse(entryId) : undefined));
}

export async function deleteJournalAction(entryId: string) {
  return run((userId, db) => selfcare.deleteJournal(db, userId, id.parse(entryId)));
}

export async function deleteAllJournalAction() {
  return run((userId, db) => selfcare.deleteAllJournal(db, userId));
}

export async function deleteSentimentHistoryAction() {
  return run((userId, db) => selfcare.deleteSentimentHistory(db, userId));
}

export async function addGoalAction(title: string, icon?: string | null) {
  return run((userId, db) => selfcare.addGoal(db, userId, z.string().max(80).parse(title), icon ? z.string().max(16).parse(icon) : null));
}

export async function toggleGoalAction(goalId: string, done: boolean) {
  return run(async (userId, db) => selfcare.toggleGoal(db, userId, id.parse(goalId), await today(db, userId), z.boolean().parse(done)));
}

export async function deleteGoalAction(goalId: string) {
  return run((userId, db) => selfcare.deleteGoal(db, userId, id.parse(goalId)));
}

export async function setFavoriteQuoteAction(quoteId: string, fav: boolean) {
  return run((userId, db) => selfcare.setFavoriteQuote(db, userId, z.string().max(10).parse(quoteId), z.boolean().parse(fav)));
}

export async function setFavoriteStickerAction(ref: string, fav: boolean) {
  return run((userId, db) => selfcare.setFavoriteSticker(db, userId, z.string().max(80).parse(ref), z.boolean().parse(fav)));
}

/** Saves a calculator result to history (re-evaluated on the server; never trusts the client's result). */
export async function saveCalcAction(expression: string) {
  return run(
    async (userId, db) => {
      const prefs = await getPreferences(db, userId);
      if (!prefs.saveCalculatorHistory) return null;
      const r = evaluate(z.string().max(300).parse(expression));
      if (!r.ok) return null;
      await selfcare.addCalcHistory(db, userId, expression, r.value);
      return r.value;
    },
    { revalidate: false },
  );
}

export async function listCalcHistoryAction() {
  return run((userId, db) => selfcare.listCalcHistory(db, userId), { revalidate: false });
}

export async function clearCalcHistoryAction() {
  return run((userId, db) => selfcare.clearCalcHistory(db, userId), { revalidate: false });
}
