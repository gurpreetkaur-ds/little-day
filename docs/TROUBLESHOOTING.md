# Troubleshooting

| Symptom | Fix |
| --- | --- |
| `RuntimeError: Aborted()` from PGlite | Another process has `.data/pglite` open (two dev servers, or `db:seed` while `dev` runs). Stop all, retry. If the folder is corrupted: `rm -rf .data/pglite && npm run db:migrate`. |
| Redirect loop to `/sign-in` | Stale cookie for a different `BETTER_AUTH_SECRET`/DB. Clear site cookies. Check `BETTER_AUTH_URL` matches the URL you're using. |
| "Invalid origin" on sign-in in production | `BETTER_AUTH_URL` must exactly equal the browser origin (scheme + host, no trailing slash). |
| Password reset email never arrives | Set `RESEND_API_KEY` and a verified `EMAIL_FROM`. In dev the link is printed in the server console. |
| Companion says "Built-in analyzer" | No AI configured, or the provider failed or timed out (fallback by design). Locally set `AI_GATEWAY_API_KEY`; on Vercel enable AI Gateway. Check `AI_MODEL` is a valid gateway ID. |
| `DATABASE_URL must be set in production` | Add the Neon integration or set the variable for that environment. |
| Migration fails on deploy | Read the build log. Fix the migration and redeploy. The previous deployment keeps serving. For prepared-statement errors, make sure migrations use `DATABASE_URL_UNPOOLED`. |
| Styles missing (`Unknown at rule @theme`) | `next.config.ts` must keep the `@tailwindcss/turbopack` loader rule. |
| Notifications don't appear on iPhone | iOS 16.4+, installed to Home Screen, permission granted from Settings. They fire while the app is open (see NOTIFICATIONS.md). |
| Custom sticker images broken after a long time open | Signed URLs expire after 1 hour. Reload the page. |
| Totals ignore some transactions | Totals are per your preferred currency. Other currencies are listed but never converted, and a note appears on the Finance page. |
| `npm audit` shows highs | Check `npm run audit:prod`. The current highs are dev-only ESLint dependencies (SECURITY.md). |
| Playwright: "Executable doesn't exist" | `npx playwright install chromium` |
