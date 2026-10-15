# Backup & recovery

## Production (Neon)
- **Point-in-time restore (PITR)**: Neon keeps history (retention depends on plan: free ≈ 1 day, paid up to 30 days). To recover: Neon console → project → **Branches → Restore**, or create a branch "as of" a timestamp, verify the data, then promote or swap the connection string.
- **Logical backups (recommended weekly, stored off-platform):**
  ```bash
  pg_dump "$DATABASE_URL_UNPOOLED" --format=custom --no-owner --file=littleday-$(date +%F).dump
  ```
  Store encrypted (e.g. `age`/`gpg`) in separate storage. Backups contain personal journal and finance data, so treat them as sensitive.
- **Restore a dump** into an empty database:
  ```bash
  pg_restore --no-owner --dbname "$NEW_DATABASE_URL" littleday-YYYY-MM-DD.dump
  ```
  Then point `DATABASE_URL` at it and redeploy. Migrations are already recorded in `drizzle.__drizzle_migrations`.
- **Test a restore quarterly** into a Neon branch and click through the app.

## Code & config
- Code: GitHub (protect `main`). Rollback: Vercel → Deployments → previous deployment → **Promote** (instant).
- Env vars: keep a private, offline record of which variables exist (not their values in plain text). Secrets can be rotated: changing `BETTER_AUTH_SECRET` signs everyone out and invalidates sticker URLs, but loses no data.

## Per-user recovery
- Users can export everything as JSON and transactions as CSV in Settings.
- Deleted content is not recoverable by the user. Only database PITR can recover it within the retention window.

## Local development
- PGlite data: `.data/pglite`. Copy the folder (with the app stopped) to back it up, or delete it and run `npm run db:migrate && npm run db:seed` to start fresh.
