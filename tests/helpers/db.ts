import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import type { Database } from "@/db";
import * as schema from "@/db/schema";
import { seedUserDefaults } from "@/server/services/onboarding";

/** A fresh in-memory Postgres (PGlite) with all migrations applied. */
export async function createTestDb() {
  const client = new PGlite();
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder: "./drizzle" });
  return { db: db as unknown as Database, close: () => client.close() };
}

export async function createUser(db: Database, name: string) {
  const id = crypto.randomUUID();
  await db.insert(schema.user).values({ id, name, email: `${name.toLowerCase()}-${id.slice(0, 6)}@example.test` });
  await seedUserDefaults(db, id);
  return id;
}
