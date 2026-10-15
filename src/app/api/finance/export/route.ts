import { db } from "@/db";
import { getSession } from "@/server/auth-guard";
import { jsonError } from "@/server/http";
import { transactionsCsv } from "@/server/services/finance";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const session = await getSession();
  if (!session) return jsonError(401, "Please sign in again.");
  const month = new URL(req.url).searchParams.get("month");
  const validMonth = month && /^\d{4}-(0[1-9]|1[0-2])$/.test(month) ? month : undefined;
  const csv = await transactionsCsv(db, session.user.id, validMonth);
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="transactions${validMonth ? `-${validMonth}` : ""}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
