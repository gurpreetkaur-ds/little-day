"use client";

import { useTheme } from "next-themes";
import { useEffect, useRef } from "react";
import { syncTimeZoneAction } from "@/app/actions/settings";
import { pickQuote } from "@/lib/quotes";

/** Invisible helpers mounted once inside the signed-in app. */
export function AppBackground({ timeZone, colorMode }: { timeZone: string; colorMode: string }) {
  const { setTheme, theme } = useTheme();

  // Keep next-themes in sync with the saved preference (so it follows the user across devices).
  useEffect(() => {
    if (colorMode && theme !== colorMode) setTheme(colorMode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [colorMode]);

  // First run: adopt the browser's time zone instead of the UTC default.
  useEffect(() => {
    const browserTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (timeZone === "UTC" && browserTz && browserTz !== "UTC") void syncTimeZoneAction(browserTz);
  }, [timeZone]);

  // Register the service worker (production only, so dev builds never get stale caches).
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {});
  }, []);

  return <NotificationScheduler />;
}

type Upcoming = {
  reminders: Array<{ key: string; title: string; body: string; at: string }>;
  dailyQuote: string | null;
  breakReminders: number | null;
};

/**
 * In-app reminder delivery while the app is open (works in browsers and installed PWAs,
 * including iOS 16.4+ Home Screen apps). Uses the service worker to show notifications where
 * available. It never fires without the user's explicit Notification permission.
 */
function NotificationScheduler() {
  const timers = useRef<number[]>([]);

  useEffect(() => {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    let cancelled = false;

    async function show(title: string, body: string, tag: string) {
      if (Notification.permission !== "granted") return;
      const shownKey = `ld-notified:${tag}`;
      try {
        if (localStorage.getItem(shownKey)) return;
        localStorage.setItem(shownKey, "1");
      } catch {}
      const reg = await navigator.serviceWorker?.getRegistration().catch(() => undefined);
      if (reg) await reg.showNotification(title, { body, tag, icon: "/icons/192" });
      else new Notification(title, { body, tag });
    }

    async function load() {
      if (Notification.permission !== "granted") return;
      const res = await fetch("/api/reminders/upcoming", { cache: "no-store" }).catch(() => null);
      if (!res?.ok || cancelled) return;
      const data = (await res.json()) as Upcoming;
      timers.current.forEach(clearTimeout);
      timers.current = [];
      const now = Date.now();
      for (const r of data.reminders) {
        const delay = Math.max(0, new Date(r.at).getTime() - now);
        if (delay < 2 ** 31 - 1) timers.current.push(window.setTimeout(() => show(r.title, r.body, r.key), delay));
      }
      if (data.dailyQuote) {
        const [h, m] = data.dailyQuote.split(":").map(Number);
        const at = new Date();
        at.setHours(h, m, 0, 0);
        const day = at.toISOString().slice(0, 10);
        const delay = at.getTime() - now;
        const q = pickQuote();
        if (delay >= -60 * 60 * 1000) {
          timers.current.push(window.setTimeout(() => show("A little note for today 🌷", q.text, `quote:${day}`), Math.max(0, delay)));
        }
      }
    }

    void load();
    const refresh = window.setInterval(load, 10 * 60 * 1000);
    const onVisible = () => document.visibilityState === "visible" && load();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      clearInterval(refresh);
      timers.current.forEach(clearTimeout);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  return null;
}
