# Security checklist

## Implemented

- [x] **Authentication**: Better Auth email/password, scrypt-hashed passwords, 10–128 characters, httpOnly SameSite=Lax session cookies (Secure in production), 30-day sessions, all sessions revoked on password reset, reset tokens expire in 30 min, and reset requests don't reveal whether an account exists.
- [x] **Authorization on the server**: every page calls `requireUser()`, every action and route calls `requireUserId()`/`getSession()`, and every query in `src/server/services` filters by `user_id`. Linked references are ownership-checked (`assertOwned`). Cross-user isolation is covered by `tests/unit/authorization.test.ts` and an e2e test.
- [x] `proxy.ts` only does optimistic redirects. It is **not** relied on for security.
- [x] **Input validation**: shared Zod schemas, re-validated on the server for every mutation. Amounts are parsed with exact decimals and limited ranges. Sticker refs are allow-listed.
- [x] **Injection**: Drizzle parameterises all queries. `ILIKE` wildcards in search are escaped. CSV export neutralises spreadsheet formulas.
- [x] **XSS**: React escaping, no `dangerouslySetInnerHTML`, nonce-based CSP with `strict-dynamic` (no inline or eval scripts in production), SVG uploads rejected.
- [x] **CSRF**: Server Actions get Next.js origin checks, Better Auth checks origins, and custom JSON routes require a same-origin `Origin` header. Cookies are SameSite=Lax.
- [x] **Calculator**: hand-written parser with no `eval`/`Function`, plus length and nesting limits.
- [x] **Rate limiting** (database-backed, works across serverless instances): sign-in 5/min, sign-up 3/min, password reset 3/5 min, AI 20/h per user, uploads 20/h, exports 10/h.
- [x] **Uploads**: 512 KB cap (and a 1 MB Server Action body limit), type detected from magic bytes (PNG/JPEG/WebP/GIF only), stored privately in Postgres, served through HMAC-signed expiring URLs **and** an owner session check, with `nosniff`, `CSP: default-src 'none'; sandbox`.
- [x] **Headers**: CSP, HSTS (preload-ready), X-Frame-Options DENY, frame-ancestors 'none', nosniff, Referrer-Policy, Permissions-Policy, COOP. `X-Powered-By` removed.
- [x] **Secrets**: server-only (`server-only` imports guard server modules). No `NEXT_PUBLIC_` secrets. `.env*` git-ignored. `.env.example` has placeholders only. AI keys are used only in server routes.
- [x] **Privacy-conscious logging**: errors log name, code and the first message line only, never request bodies or query params. Journal text is never logged. The AI route doesn't log input.
- [x] **AI**: opt-in with timestamped consent, analysis only on explicit submit, results validated, deterministic fallback, no diagnosis, crisis-safe instruction, not used for training.
- [x] **Service worker** never caches `/api/*` or personal HTML.
- [x] **Data rights**: JSON export, CSV export, delete journal, history or all content, delete account (password re-check, cascades).
- [x] **Open redirect** prevented on sign-in `?next=`.

## Before going live

- [ ] Strong, unique `BETTER_AUTH_SECRET` per environment
- [ ] `BETTER_AUTH_URL` set to the HTTPS custom domain
- [ ] Email provider configured (password recovery won't work without it)
- [ ] `npm run audit:prod` clean or triaged
- [ ] Neon point-in-time restore enabled and tested (BACKUP_RECOVERY.md)
- [ ] Vercel Firewall / Attack Challenge Mode known in case of abuse
- [ ] Optional: email verification (`requireEmailVerification: true` in `src/lib/auth.ts`) and 2FA (Better Auth `twoFactor` plugin)

## Dependency audit status (at time of writing)

- `npm audit --omit=dev`: **0 high/critical**. 4 moderate advisories come from `drizzle-kit`'s bundled old `esbuild` (a dev-server CORS issue). npm counts drizzle-kit only because `better-auth` lists it as an optional peer. It's a migration CLI that never runs in the request path.
- Full `npm audit` also reports highs in the **dev-only** tooling chain (`eslint-config-next`/`shadcn` CLI → `fast-glob → micromatch → braces`), which doesn't ship to production.
- CI fails on any new high/critical production advisory (`npm audit --omit=dev --audit-level=high`).

## Known limitations

- Rate-limit IPs come from `x-forwarded-for`, which is trustworthy on Vercel. If you self-host behind another proxy, make sure it overwrites that header.
- No CAPTCHA on sign-up. Add Vercel BotID or Turnstile if you open registration widely.
