import { drizzle as drizzlePostgres, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

export type Database = PostgresJsDatabase<typeof schema>;

/**
 * Database selection:
 * - DATABASE_URL set  → PostgreSQL over TCP (Neon, Supabase, RDS, local Postgres…). Required in production.
 * - DATABASE_URL unset → embedded PGlite (real Postgres compiled to WASM) at ./.data/pglite for local dev.
 *
 * PGlite and postgres-js expose the same Drizzle query-builder API, so the rest of the app
 * only sees the `Database` type.
 */
function createDb(): Database {
  const url = process.env.DATABASE_URL;
  if (url) {
    const client = postgres(url, {
      max: process.env.VERCEL ? 1 : 10,
      prepare: !/pooler|pgbouncer/.test(url),
    });
    return drizzlePostgres(client, { schema });
  }
  if (process.env.NODE_ENV === "production" && process.env.VERCEL) {
    throw new Error("DATABASE_URL must be set in production. PGlite is for local development only.");
  }
  // Loaded lazily so production bundles never touch the WASM build.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { PGlite } = require("@electric-sql/pglite") as typeof import("@electric-sql/pglite");
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { drizzle } = require("drizzle-orm/pglite") as typeof import("drizzle-orm/pglite");
  const client = new PGlite(process.env.PGLITE_DIR ?? ".data/pglite");
  return drizzle(client, { schema }) as unknown as Database;
}

// One client per process. Cached on globalThis in every environment: Next.js bundles route
// handlers and pages as separate module graphs, and HMR re-evaluates modules in dev — without
// this, a process could open several pools (or several PGlite instances on one data dir).
const globalForDb = globalThis as unknown as { __littleDayDb?: Database };

export function getDb(): Database {
  return (globalForDb.__littleDayDb ??= createDb());
}

/**
 * Lazy handle: nothing connects at import time, so `next build` (which imports route modules
 * in parallel workers to collect page data) never opens a database connection.
 */
export const db: Database = new Proxy({} as Database, {
  get(_target, prop) {
    const real = getDb() as unknown as Record<PropertyKey, unknown>;
    const value = real[prop];
    return typeof value === "function" ? value.bind(real) : value;
  },
});

export { schema };
