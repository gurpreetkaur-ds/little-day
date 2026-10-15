# Deploying to Vercel

Status: the app is **build-ready** (`next build` passes). Deployment, the production database and the domain need your accounts, so the steps below are for you to run. Nothing here has been deployed yet.

## 1. GitHub

```bash
cd todoit
gh repo create little-day --private --source=. --push   # or create the repo on github.com, then:
# git remote add origin git@github.com:<you>/little-day.git && git push -u origin main
```

`.env*` files (except `.env.example`) and `.data/` are git-ignored. Check `git status` before the first push.

## 2. Vercel project

1. vercel.com → **Add New → Project** → import the repo. If the repo root contains other folders, set **Root Directory** to `todoit`.
2. Framework preset **Next.js**. `vercel.json` sets the build command to `npm run vercel-build`.
3. Node.js 20.x or 22.x.

## 3. Production database (Neon)

1. Project → **Storage → Create → Neon (Postgres)** → connect to the project for Production and Preview.
2. This injects `DATABASE_URL` (pooled) and `DATABASE_URL_UNPOOLED`. The app uses the pooled URL; migrations use the unpooled one.
3. Optional: enable Neon **branching for previews** and set `MIGRATE_ON_PREVIEW=1` for the Preview environment, so each preview gets an isolated database copy. **Never point previews at the production DB with migrations enabled.**

## 4. Environment variables (Project → Settings → Environment Variables)

| Name | Production | Preview | Notes |
| --- | --- | --- | --- |
| `BETTER_AUTH_SECRET` | ✅ unique | ✅ different value | `openssl rand -base64 32`. **Secret** |
| `BETTER_AUTH_URL` | `https://your-domain.com` | leave unset (falls back to request host) or a fixed preview URL | Canonical origin |
| `DATABASE_URL` | from Neon | from Neon (branch) | **Secret** |
| `AI_MODEL` | `anthropic/claude-haiku-5.5` | same | Optional |
| `AI_GATEWAY_API_KEY` | not needed on Vercel (OIDC) | not needed | Needed only locally |
| `RESEND_API_KEY`, `EMAIL_FROM` | ✅ for password reset email | optional | **Secret**. `EMAIL_FROM` must be a verified sender |
| `NEXT_PUBLIC_APP_NAME` | optional | optional | Public, not a secret |

Never prefix secrets with `NEXT_PUBLIC_`. Pull them locally with `vercel env pull .env.local`.

### AI Gateway
Project → **AI Gateway** → enable. On Vercel the SDK authenticates with the deployment's OIDC token, so there's no key to store. Without it, the companion still works using the built-in deterministic analyzer.

## 5. Migrations during deploy

`scripts/vercel-build.ts` runs:
- **production:** `migrate` (unpooled URL), then `next build`
- **preview:** only `next build`, unless `MIGRATE_ON_PREVIEW=1`

Migrations are idempotent (Drizzle's journal table). If a migration fails, the build fails and the previous deployment keeps serving.

## 6. First deploy & verification

1. Deploy (push to `main`, or `vercel --prod`).
2. Open the `*.vercel.app` URL → sign up → create a task, an event, an expense → reload, and confirm they persist.
3. Check response headers: `curl -sI https://<url>/sign-in` should show `content-security-policy`, `strict-transport-security`, `x-frame-options: DENY`.
4. Confirm no secrets leaked into client bundles: `grep -r "BETTER_AUTH_SECRET\|DATABASE_URL" .next/static` must return nothing.
5. On iPhone Safari: open → Share → Add to Home Screen → launch and sign in.
6. Then connect your domain: [CUSTOM_DOMAIN.md](CUSTOM_DOMAIN.md).

## 7. Monitoring & error reporting

- **Vercel Observability / Logs**: server errors are logged as `[action] unexpected error: <name> <code> <first line>`. Request payloads are deliberately never logged.
- **Speed Insights / Web Analytics**: enable in the dashboard if you want them (privacy-friendly, no cookies).
- **Error reporting (optional)**: add Sentry with `@sentry/nextjs`. Set `sendDefaultPii: false` and scrub request bodies, since journal and finance text must not be sent.
- **Uptime**: point any monitor at `/sign-in` (200 expected).
- **Backups**: see [BACKUP_RECOVERY.md](BACKUP_RECOVERY.md).
