import { NextResponse } from "next/server";
import { db } from "@/db";
import { analyzeSentiment } from "@/lib/sentiment/analyze";
import { analyzeRequestSchema } from "@/lib/sentiment/types";
import { getSession } from "@/server/auth-guard";
import { isSameOrigin, jsonError } from "@/server/http";
import { hitRateLimit } from "@/server/rate-limit";
import { getPreferences } from "@/server/services/preferences";
import { saveSentiment, upsertJournal } from "@/server/services/selfcare";

export const runtime = "nodejs";
export const maxDuration = 30;

/**
 * POST /api/ai/sentiment — analyses a reflection the user explicitly submitted.
 * - requires a session, same-origin request and the user's opt-in consent
 * - rate limited per user
 * - stores only {label, confidence, source}; the text is stored only if the user ticks
 *   "save to journal", and is never logged
 */
export async function POST(req: Request) {
  if (!isSameOrigin(req)) return jsonError(403, "Forbidden");
  const session = await getSession();
  if (!session) return jsonError(401, "Please sign in again.");
  const userId = session.user.id;

  const limit = await hitRateLimit(db, `ai:${userId}`, 20, 60 * 60);
  if (!limit.allowed) return jsonError(429, "You've checked in a lot this hour — take a breath and try again a bit later.");

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError(400, "Invalid request");
  }
  const parsed = analyzeRequestSchema.safeParse(body);
  if (!parsed.success) return jsonError(400, parsed.error.issues[0]?.message ?? "Invalid request");

  const prefs = await getPreferences(db, userId);
  if (!prefs.aiEnabled) {
    return jsonError(403, "Turn on the companion in Settings → Privacy first.");
  }

  const result = await analyzeSentiment(parsed.data.text, { useAi: true, energy: parsed.data.energy });
  let journalEntryId: string | null = null;
  if (parsed.data.saveAsJournal) {
    journalEntryId = await upsertJournal(db, userId, { kind: "journal", body: parsed.data.text, title: "Check-in" });
  }
  await saveSentiment(db, userId, result, journalEntryId);

  return NextResponse.json({ ...result, journalEntryId }, { headers: { "Cache-Control": "no-store" } });
}
