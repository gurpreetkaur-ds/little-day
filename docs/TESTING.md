# Testing

```bash
npm run typecheck
npm run lint
npm test            # Vitest: ~5 s
npm run test:e2e    # Playwright: builds the app, ~1–2 min
```

First-time e2e setup: `npx playwright install chromium`.

## What's covered

**Unit / service (`tests/unit`, real Postgres via in-memory PGlite)**
- `calculator.test.ts`: precedence, exact decimals, calculator percentages, functions, malicious and invalid input
- `money.test.ts`: currency digits (USD/JPY/BHD), parsing, formatting, summaries, exact splits
- `recurrence.test.ts`: DST-safe expansion, ranges, exDates/count/until, month-end clamping, determinism
- `sentiment-quotes.test.ts`: fallback labels, negation, determinism, no guilt language, quote non-repetition
- `services.test.ts`: stickers/tags/subtasks persistence, recurring task idempotency, Reset My Day, reminder replacement, single-occurrence edits, bill reminder de-duplication, birthdays, finance totals/budgets/multi-currency, CSV safety, server-side amount validation
- `authorization.test.ts`: every service called as user B against user A's tasks, events, transactions, accounts, budgets, journal, sentiment, stickers, export and account deletion

**End-to-end (`tests/e2e`, production build, throwaway DB)**
- Auth redirect, task + sticker persistence across reload and re-login, completion
- Cross-user isolation in the UI and export, CSRF rejection on the AI route
- Calculator precedence and divide-by-zero handling
- Finance: inline math in the amount field, totals, CSV
- Companion opt-in and fallback analysis
- Quote changes per session
- PWA manifest, icons, service worker
- iPhone viewport: no horizontal overflow on any page, bottom tabs and More sheet, event sheet

## Manual iPhone checklist
- [ ] Add to Home Screen, then launch: standalone, safe areas respected (notch and home indicator)
- [ ] Inputs don't zoom on focus. Date and time pickers are native.
- [ ] Bottom sheet dialogs scroll and the keyboard doesn't hide the Save button
- [ ] Notifications (iOS 16.4+, installed app only): allow in Settings and check that a reminder 10 min ahead fires while open
- [ ] Dark mode follows the system when set to Auto
