# Notifications, PWA & iOS limits

## What works today
- **Installable PWA**: manifest (standalone, icons incl. maskable, shortcuts), Apple touch icon, `viewport-fit=cover` with safe-area padding, theme colors.
- **Offline**: the service worker caches only the public app shell (hashed JS/CSS, icons, `/offline`). Personal data is never cached on the device. Offline, navigations show a friendly offline page.
- **In-app reminders**: while the app is open (tab or installed PWA), `NotificationScheduler` fetches `/api/reminders/upcoming` (next 24 h of event and task reminders, plus the optional daily quote) and shows notifications at the right time through the service worker. It runs only after the user grants permission in Settings.
- **Repeating task reminders**: a task can "keep reminding me" every 30 min – 4 h until it's ticked off. Repeats only fire inside the user's active hours (Settings → Notifications).
- **Hourly task check-ins** (opt-in): every 1–6 hours within the active hours, a single summary of tasks coming up next, still due today, and unfinished from earlier days. Each part can be switched off, and a check-in with nothing to say is skipped. Logic lives in `src/lib/reminders.ts`.
- **Focus timer & break reminders**: toast plus notification when a session ends.

## Honest limitations
- **A PWA is not a native app.** When the app is fully closed, nothing runs on the device, so the in-app scheduler can't fire.
- **iOS/iPadOS**: web notifications require iOS 16.4+, **and** the site must be added to the Home Screen, **and** permission must be requested from a user tap (the Settings button does this). Safari tabs (not installed) cannot show notifications.
- iOS has no Background Sync or periodic background fetch for web apps, and splash screens use the manifest background color (no device-specific startup images are generated).
- Badging, widgets, Siri and Live Activities are native-only.

## Adding true background push (future work)
1. Generate VAPID keys (`npx web-push generate-vapid-keys`). Store the private key as a server env var and expose the public key.
2. Add a `push_subscription` table (user_id, endpoint, p256dh, auth) and a route to save subscriptions from `registration.pushManager.subscribe()`.
3. Add a Vercel Cron (every 5 min) that computes due reminders (reuse the logic in `api/reminders/upcoming`) and sends them with `web-push`, plus a `push` event handler in `public/sw.js`.
4. This works on iOS 16.4+ for installed PWAs.

## Future native client
All business logic lives behind server actions and services with owner-scoped queries. A SwiftUI (or React Native/Expo) client would need a small JSON API layer over `src/server/services/*` plus Better Auth's bearer-token plugin. The schema and services need no changes.
