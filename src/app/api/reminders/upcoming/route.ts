import { and, eq, isNotNull, isNull } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { task } from "@/db/schema";
import { addDays, todayInTz, zonedToUtc } from "@/lib/dates";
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
  const today = todayInTz(prefs.timeZone);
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
  if (notif.taskReminders) {
    const rows = await db
      .select({ id: task.id, title: task.title, dueDate: task.dueDate, dueTime: task.dueTime, m: task.remindMinutesBefore, icon: task.icon })
      .from(task)
      .where(and(eq(task.userId, userId), eq(task.status, "open"), isNull(task.archivedAt), isNotNull(task.remindMinutesBefore), isNotNull(task.dueDate)));
    for (const t of rows) {
      const at = zonedToUtc(t.dueDate!, t.dueTime ?? "09:00", prefs.timeZone).getTime() - (t.m ?? 0) * 60_000;
      if (at >= now - 60_000 && at <= horizon) {
        out.push({ key: `t:${t.id}:${t.dueDate}`, title: `${t.icon ?? "🌷"} ${t.title}`, body: "A gentle reminder", at: new Date(at).toISOString() });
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
