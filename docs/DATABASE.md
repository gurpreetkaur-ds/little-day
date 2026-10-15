# Database

PostgreSQL via Drizzle ORM. The schema lives in `src/db/schema.ts`, migrations in `drizzle/`.

## Environments

| Where | Database | How |
| --- | --- | --- |
| Local dev | PGlite at `.data/pglite` | Leave `DATABASE_URL` empty |
| Local with real Postgres | Any Postgres 15+ | `DATABASE_URL=postgres://user:pass@localhost:5432/littleday` |
| Tests | In-memory PGlite (unit), `.data/pglite-e2e` (e2e) | Automatic |
| Preview / Production | Managed Postgres (recommended: **Neon** via the Vercel Marketplace) | `DATABASE_URL` set by the integration |

`budget` uses `UNIQUE … NULLS NOT DISTINCT`, so **Postgres 15+** is required.

## Workflow for schema changes

1. Edit `src/db/schema.ts`.
2. `npm run db:generate -- --name short_description` creates `drizzle/NNNN_short_description.sql`. Review the SQL.
3. `npm run db:migrate` applies it locally. Commit the migration with the code.
4. Production migrates during `npm run vercel-build` (see DEPLOYMENT.md).

Prefer additive, backwards-compatible migrations (add a nullable column, deploy, backfill, then tighten), because the previous deployment keeps serving while the new one builds.

## Design notes

- **Ownership.** Every private table has `user_id → user.id ON DELETE CASCADE`. All reads and writes go through `src/server/services/*`, which always filter by `userId`. Foreign references (category, account, task) are checked with `assertOwned` before linking.
- **Money** is stored as `bigint` minor units plus an ISO currency, never as floats.
- **Dates.** Calendar dates are `date`. Event times are wall-clock `HH:mm` plus an IANA `time_zone`; `starts_at` (timestamptz) holds the first occurrence for indexing. Recurring events are **expanded at read time**, so edits never leave duplicate rows. Single-occurrence deletions use `ex_dates`.
- **Duplicate guards.** `task_series_due_unique` (recurring task instances), `event_source_tx_unique` (bill reminders), `reminder_event_minutes` (reminders).
- **Stickers** on cards are a validated JSONB array of `{ref, size, position}`. Uploaded images live in `custom_sticker` (bytea, max 512 KB) and are served only through signed, expiring, owner-checked URLs.
- **Sentiment results** store `{label, confidence, source}` only, never the analysed text.
- **Bank integration readiness.** `finance_account.external_provider` / `external_ref` are reserved for a future authorised aggregator (e.g. Plaid). Never store bank credentials.

## Local Postgres instead of PGlite

```bash
createdb littleday
echo 'DATABASE_URL="postgres://localhost:5432/littleday"' >> .env.local
npm run db:migrate && npm run dev
```
