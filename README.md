# Little Day 🌷

A calm, minimalist life OS: tasks with stickers, a calendar, a private budget planner, a calculator, self-care tools and an opt-in AI companion. It works in iPhone/iPad Safari, desktop browsers, and as an installable PWA.

> The app name is configurable via `NEXT_PUBLIC_APP_NAME`.

## Features

| Area | What's included |
| --- | --- |
| **Home** | Time-of-day greeting, rotating quote (new each session, never the previous one, save/favorite, "another"), progress ring, today's + carried-over tasks, today's events and upcoming birthdays, mini calendar, mood/energy check-in, water tracker, today's spending, quick-add, quick calc, weekly chart |
| **Tasks** | Today / Upcoming / Inbox / All / Completed / Archived views; search, sort, priority/category/tag filters; drag-and-drop plus keyboard-accessible reordering; due date and time, priority, categories, tags, colors, emoji icons; **stickers** (library, favorites, private uploads, size and corner placement, live preview); checklists; recurring tasks; reminders; archive/restore/delete; focus timer; **Just 5 Minutes**; **One Small Step** (AI or template breakdown); gentle reschedule |
| **Calendar** | Month / week / day / agenda; birthdays (auto-yearly, countdowns), meetings, classes, appointments, bills, self-care, custom types; all-day, multi-day, location, notes, color, icons, stickers, multiple reminders; recurrence with end date; edit, duplicate, delete one or all, reschedule one occurrence; tasks shown on dates; event↔task links; bill-reminder suggestions from recurring payments (approval required, never duplicated) |
| **Finance** | Income, expenses, net cash flow, savings rate, budget left, month-over-month change; transactions with category, payment method, account, notes, icon, stickers, recurrence; search, filter, pagination; overall and per-category budgets with warnings; savings goals; manual accounts; 6-month trend chart; CSV export. Exact integer/decimal money math, multi-currency aware |
| **Calculator** | Precedence, parentheses, %, ±, delete, scientific mode (deg/rad), keyboard input, copy, history (kept separate from transactions), discount/percent/split helpers, "use as expense/income". Safe parser with no `eval` |
| **Self-Care** | Mood, energy, sleep; water; journal, gratitude, wins and notes with stickers; daily affirmation; small self-care goals; favorite quotes |
| **AI Companion** | Opt-in, with an explanation of what is processed; sentiment label + confidence + plain-language explanation + next step + encouragement; energy-matched task suggestions; **Reset My Day** with preview; dismissable; deletable history; deterministic fallback |
| **Insights** | 30-day productivity, 6-month cash flow, category spending, optional mood trend |
| **Settings** | Name, 5 pastel palettes, light/dark/auto, currency, time zone, week start, water goal, notifications, AI consent, mood trends, calculator history, install instructions, JSON/CSV export, delete journal/history/all content/account |

## Tech stack

Next.js 16 (App Router, Turbopack) · React 19 · TypeScript · Tailwind CSS v4 + shadcn/ui (Base UI) · Lucide · Drizzle ORM + PostgreSQL · Better Auth · Vercel AI SDK v7 through AI Gateway · Recharts · Zod · decimal.js · Vitest · Playwright.

**Trade-offs**
- **Drizzle** over Prisma: no binary engine, fast cold starts on Vercel, and the same query API works on PGlite.
- **PGlite** (Postgres compiled to WASM) is used **for local development and tests only**. It's real Postgres, not SQLite, and needs no Docker. Production requires `DATABASE_URL`.
- **Better Auth** over Auth.js: first-class email/password with reset flows, database-backed rate limiting, and a Drizzle adapter.
- **No React Hook Form.** Forms are small controlled components validated by shared Zod schemas, which the server re-validates. This saves a dependency without losing safety.
- **Animations are CSS** (`prefers-reduced-motion` respected) rather than Framer Motion, to keep the bundle light.
- **Cache Components / PPR are off.** Every page is personal and per-request, so prerendering gains little.

## Quick start

```bash
cd todoit
npm install
cp .env.example .env.local      # then set BETTER_AUTH_SECRET (openssl rand -base64 32)
npm run dev                     # applies migrations to local PGlite, starts http://localhost:3000
npm run db:seed                 # optional demo: demo@littleday.local / little-day-demo (stop dev first)
```

PGlite allows one process at a time, so stop `npm run dev` before running `db:seed` or `db:migrate`.

## Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Migrate, then start the dev server |
| `npm run build` / `start` | Production build / serve |
| `npm run typecheck` · `lint` | TypeScript and ESLint |
| `npm test` | Vitest: unit, service and authorization tests against in-memory Postgres |
| `npm run test:e2e` | Playwright against a production build with a throwaway DB |
| `npm run db:generate` | Create a migration after editing `src/db/schema.ts` |
| `npm run db:migrate` | Apply migrations (Postgres if `DATABASE_URL` is set, else PGlite) |
| `npm run db:seed` | Local demo data (refuses to run in production) |
| `npm run vercel-build` | Vercel build command (migrates production safely, then builds) |
| `npm run audit:prod` | Vulnerability audit of production dependencies |

## Project layout

```
src/
  app/                 routes: (app)/ signed-in pages, (auth)/ sign-in etc., api/, actions/ (server actions)
  components/          UI: app shell, tasks, calendar, finance, calculator, selfcare, companion, charts, stickers, ui (shadcn)
  db/                  schema.ts (all tables), index.ts (Postgres or PGlite)
  lib/                 pure logic: money, calculator, recurrence, dates, quotes, sentiment, validation
  server/              auth guard, rate limiter, signed URLs, services/ (all data access, scoped by owner)
  proxy.ts             CSP nonce + optimistic auth redirect
drizzle/               SQL migrations
scripts/               migrate, seed, vercel-build
tests/unit, tests/e2e
docs/                  deployment, domain, security, testing, troubleshooting, backup, notifications
```

## Documentation

- [Database setup & migrations](docs/DATABASE.md)
- [Vercel deployment](docs/DEPLOYMENT.md)
- [Custom domain & DNS](docs/CUSTOM_DOMAIN.md)
- [Security checklist](docs/SECURITY.md)
- [Testing](docs/TESTING.md)
- [Notifications, PWA & iOS limits](docs/NOTIFICATIONS.md)
- [Backup & recovery](docs/BACKUP_RECOVERY.md)
- [Troubleshooting](docs/TROUBLESHOOTING.md)
