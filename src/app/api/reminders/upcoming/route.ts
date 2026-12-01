import { and, eq, isNotNull, isNull, lte } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { task } from "@/db/schema";
import { addDays, todayInTz, zonedToUtc } from "@/lib/dates";
import { nudgeMessage, nudgeTimes, repeatingReminderTimes, slotInstant } from "@/lib/reminders";
import { getSession } from "@/server/auth-guard";
import { jsonError } from "@/server/http";
import { listOccurrences } from "@/server/services/events";
import { getNotificationPrefs, getPreferences } from "@/server/services/preferences";

export const runtime = "nodejs";

/**
 * Reminders due in the next 24h, for the in-app notification scheduler (runs while the app is
 * open). Background delivery when the app is closed needs Web Push — see docs/NOTIFICATIONS.md.
 */
export async function GET() {
  const session = await getSession();
  if (!session) return jsonError(401, "Please sign in again.");
  const userId = session.user.id;
  const [prefs, notif] = await Promise.all([getPreferences(db, userId), getNotificationPrefs(db, userId)]);
  if (!notif.enabled) return NextResponse.json({ reminders: [] });

  const now = Date.now();
  const horizon = now + 24 * 3600 * 1000;
  const tz = prefs.timeZone;
  const today = todayInTz(tz);
  const window = { start: notif.nudgeStart, end: notif.nudgeEnd };
  const out: Array<{ key: string; title: string; body: string; at: string }> = [];

  if (notif.eventReminders) {
    for (const o of await listOccurrences(db, userId, today, addDays(today, 2))) {
      for (const m of o.reminders) {
        const at = o.startsAt.getTime() - m * 60_000;
        if (at >= now - 60_000 && at <= horizon) {
          out.push({
            key: `e:${o.eventId}:${o.date}:${m}`,
            title: `${o.event.icon ?? "📅"} ${o.event.title}`,
            body: m === 0 ? "Starting now" : m >= 1440 ? "Tomorrow" : `In ${m >= 60 ? `${Math.round(m / 60)} h` : `${m} min`}`,
            at: new Date(at).toISOString(),
          });
        }
      }
    }
  }

  if (notif.taskReminders || notif.taskNudges) {
    // Open, dated tasks up to tomorrow — enough for per-task reminders and check-in summaries.
    const rows = await db
      .select({
        id: task.id,
        title: task.title,
        dueDate: task.dueDate,
        dueTime: task.dueTime,
        m: task.remindMinutesBefore,
        every: task.remindEveryMinutes,
        icon: task.icon,
      })
      .from(task)
      .where(and(eq(task.userId, userId), eq(task.status, "open"), isNull(task.archivedAt), isNotNull(task.dueDate), lte(task.dueDate, addDays(today, 2))));

    if (notif.taskReminders) {
      for (const t of rows) {
        if (t.m === null && t.every === null) continue;
        const firstAt = zonedToUtc(t.dueDate!, t.dueTime ?? "09:00", tz).getTime() - (t.m ?? 0) * 60_000;
        if (t.every) {
          // Keeps nudging (inside the active hours) until the task is ticked off.
          for (const { k, at } of repeatingReminderTimes(firstAt, t.every, now, horizon, tz, window)) {
            out.push({
              key: k === 0 ? `t:${t.id}:${t.dueDate}` : `t:${t.id}:${t.dueDate}:r${k}`,
              title: `${t.icon ?? "🌷"} ${t.title}`,
              body: k === 0 ? "A gentle reminder" : "Still on your list — whenever you're ready 💗",
              at: new Date(at).toISOString(),
            });
          }
        } else if (firstAt >= now - 60_000 && firstAt <= horizon) {
          out.push({ key: `t:${t.id}:${t.dueDate}`, title: `${t.icon ?? "🌷"} ${t.title}`, body: "A gentle reminder", at: new Date(firstAt).toISOString() });
        }
      }
    }

    if (notif.taskNudges) {
      const settings = {
        everyHours: notif.nudgeEveryHours,
        start: notif.nudgeStart,
        end: notif.nudgeEnd,
        upcoming: notif.nudgeUpcoming,
        pending: notif.nudgePending,
        overdue: notif.nudgeOverdue,
      };
      // Only today's slots: the summary reflects current task state, and the client refetches
      // every 10 minutes (and on focus), so later slots are recomputed with fresh counts.
      for (const slot of nudgeTimes(settings.start, settings.end, settings.everyHours)) {
        const at = slotInstant(today, slot, tz);
        if (at < now - 60_000 || at > horizon) continue;
        const msg = nudgeMessage(rows, today, slot, settings);
        if (msg) out.push({ key: `n:${today}:${slot}`, ...msg, at: new Date(at).toISOString() });
      }
    }
  }

  return NextResponse.json(
    {
      reminders: out.sort((a, b) => a.at.localeCompare(b.at)),
      dailyQuote: notif.dailyQuote ? notif.dailyQuoteTime : null,
      breakReminders: notif.breakReminders ? notif.breakIntervalMinutes : null,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
