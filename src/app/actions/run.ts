import "server-only";
import { revalidatePath } from "next/cache";
import { ZodError } from "zod";
import { db } from "@/db";
import { requireUserId, UnauthorizedError } from "@/server/auth-guard";
import { UserError, type ActionResult } from "@/server/services/common";

/**
 * Wraps every server action: authenticates, runs, revalidates, and converts errors into
 * user-safe messages. Unexpected errors are logged without request payloads (which may
 * contain journal text or financial details).
 */
export async function run<T>(
  fn: (userId: string, database: typeof db) => Promise<T>,
  opts: { revalidate?: boolean } = {},
): Promise<ActionResult<T>> {
  try {
    const userId = await requireUserId();
    const data = await fn(userId, db);
    if (opts.revalidate !== false) revalidatePath("/", "layout");
    return { ok: true, data };
  } catch (err) {
    if (err instanceof UnauthorizedError || err instanceof UserError) return { ok: false, error: err.message };
    if (err instanceof ZodError) return { ok: false, error: err.issues[0]?.message ?? "Please check the form" };
    // First line only: Drizzle appends query params (user data) on following lines.
    const e = err as { name?: string; code?: string; message?: string };
    console.error("[action] unexpected error:", e?.name ?? "Error", e?.code ?? "", (e?.message ?? "").split("\n")[0].slice(0, 160));
    return { ok: false, error: "Something went wrong. Please try again." };
  }
}
