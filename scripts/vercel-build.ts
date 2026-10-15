/**
 * Vercel build entry (set as the project's Build Command: `npm run vercel-build`).
 * Runs migrations only for production deployments, or for previews when
 * MIGRATE_ON_PREVIEW=1 (use with a per-preview Neon branch, never a shared prod DB).
 */
import { execSync } from "node:child_process";

const env = process.env.VERCEL_ENV;
const shouldMigrate = env === "production" || (env === "preview" && process.env.MIGRATE_ON_PREVIEW === "1");

if (shouldMigrate) {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required to migrate");
  // Prefer the direct (non-pooled) connection for DDL when available.
  const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
  console.log(`▶ Running migrations for ${env}`);
  execSync("npx tsx scripts/migrate.ts", { stdio: "inherit", env: { ...process.env, DATABASE_URL: url } });
} else {
  console.log(`▶ Skipping migrations (VERCEL_ENV=${env ?? "local"})`);
}
execSync("npx next build", { stdio: "inherit" });
