import { and, eq } from "drizzle-orm";
import type { PgColumn, PgTable } from "drizzle-orm/pg-core";
import type { Database } from "@/db";

/** An error whose message is safe to show to the user. */
export class UserError extends Error {}

export class NotFoundError extends UserError {
  constructor(what = "Item") {
    super(`${what} not found`);
  }
}

type OwnedTable = PgTable & { id: PgColumn; userId: PgColumn };

/**
 * Verifies a referenced row exists AND belongs to `userId`. Used before linking foreign keys
 * (category, account, task…) so a user can never attach another user's records.
 * Returns the id, or null when `id` is null.
 */
export async function assertOwned(
  db: Database,
  table: OwnedTable,
  id: string | null | undefined,
  userId: string,
  what = "Item",
): Promise<string | null> {
  if (!id) return null;
  const rows = await db
    .select({ id: table.id })
    .from(table as PgTable)
    .where(and(eq(table.id, id), eq(table.userId, userId)))
    .limit(1);
  if (rows.length === 0) throw new NotFoundError(what);
  return id;
}

export type ActionResult<T = undefined> = { ok: true; data: T } | { ok: false; error: string };
