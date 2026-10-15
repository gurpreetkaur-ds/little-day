import { NextResponse } from "next/server";
import { db } from "@/db";
import { getSession } from "@/server/auth-guard";
import { jsonError } from "@/server/http";
import { hitRateLimit } from "@/server/rate-limit";
import { exportUserData } from "@/server/services/account";

export const runtime = "nodejs";

/** Full personal data export (JSON) for the signed-in user only. */
export async function GET() {
  const session = await getSession();
  if (!session) return jsonError(401, "Please sign in again.");
  const limit = await hitRateLimit(db, `export:${session.user.id}`, 10, 3600);
  if (!limit.allowed) return jsonError(429, "Too many exports — try again later.");
  const data = await exportUserData(db, session.user.id);
  return new NextResponse(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="little-day-export-${new Date().toISOString().slice(0, 10)}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
