import { formatTimeLabel, timeInTz, zonedToUtc } from "./dates";

/**
 * Pure scheduling helpers for task reminders (no DB, no clock reads) so they can be unit-tested.
 * Times are wall-clock "HH:MM" in the user's time zone; instants are epoch milliseconds.
 */

export type NudgeSettings = {
  everyHours: number;
  start: string;
  end: string;
  upcoming: boolean;
  pending: boolean;
  overdue: boolean;
};

export type NudgeTask = { title: string; dueDate: string | null; dueTime: string | null; icon: string | null };

export const minutesOf = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
};
const hhmm = (mins: number) => `${String(Math.floor(mins / 60)).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")}`;

/** True when a wall-clock time falls inside the active window (supports windows that cross midnight). */
export function inWindow(time: string, start: string, end: string): boolean {
  const t = minutesOf(time);
  const s = minutesOf(start);
  const e = minutesOf(end);
  if (s === e) return true;
  return s < e ? t >= s && t <= e : t >= s || t <= e;
}

/**
 * Check-in times for one day: start, start + every, … up to end (inclusive).
 * A window that crosses midnight is clipped at 23:59 for that day.
 */
export function nudgeTimes(start: string, end: string, everyHours: number): string[] {
  const s = minutesOf(start);
  let e = minutesOf(end);
  if (e <= s) e = 23 * 60 + 59;
  const step = Math.max(1, Math.min(6, Math.round(everyHours))) * 60;
  const out: string[] = [];
  for (let m = s; m <= e; m += step) out.push(hhmm(m));
  return out;
}

/** Builds the check-in message for a slot, or null when there is nothing worth a nudge. */
export function nudgeMessage(tasks: NudgeTask[], today: string, slot: string, s: NudgeSettings): { title: string; body: string } | null {
  const slotMin = minutesOf(slot);
  const until = slotMin + s.everyHours * 60;
  const dueToday = tasks.filter((t) => t.dueDate === today);
  const upcoming = s.upcoming
    ? dueToday
        .filter((t) => t.dueTime && minutesOf(t.dueTime) > slotMin && minutesOf(t.dueTime) <= until)
        .sort((a, b) => a.dueTime!.localeCompare(b.dueTime!))
    : [];
  // "Pending" = still open for today and not already announced as coming up.
  const pending = s.pending ? dueToday.filter((t) => !upcoming.includes(t)) : [];
  const overdue = s.overdue ? tasks.filter((t) => t.dueDate !== null && t.dueDate < today) : [];

  const parts: string[] = [];
  if (upcoming.length) {
    const first = upcoming
      .slice(0, 2)
      .map((t) => `${t.icon ? `${t.icon} ` : ""}${t.title} at ${formatTimeLabel(t.dueTime!)}`)
      .join(", ");
    parts.push(`Coming up: ${first}${upcoming.length > 2 ? ` +${upcoming.length - 2} more` : ""}`);
  }
  if (pending.length) parts.push(`${pending.length} ${pending.length === 1 ? "task" : "tasks"} left for today`);
  if (overdue.length) parts.push(`${overdue.length} waiting from before`);
  if (!parts.length) return null;
  return { title: "🌷 Little check-in", body: `${parts.join(" · ")}. One small step at a time.` };
}

/**
 * Repeating reminder instants for one task: firstAt, firstAt + every, … that land in
 * [now − 1 min, horizon] and inside the active window. Index k=0 is the original reminder.
 */
export function repeatingReminderTimes(
  firstAt: number,
  everyMinutes: number,
  now: number,
  horizon: number,
  tz: string,
  window: { start: string; end: string },
  max = 48,
): Array<{ k: number; at: number }> {
  const step = everyMinutes * 60_000;
  if (step <= 0) return [];
  let k = Math.max(0, Math.ceil((now - 60_000 - firstAt) / step));
  const out: Array<{ k: number; at: number }> = [];
  for (; out.length < max; k++) {
    const at = firstAt + k * step;
    if (at > horizon) break;
    if (k === 0 || inWindow(timeInTz(new Date(at), tz), window.start, window.end)) out.push({ k, at });
  }
  return out;
}

/** UTC instant of a check-in slot on `day` in `tz`. */
export const slotInstant = (day: string, slot: string, tz: string) => zonedToUtc(day, slot, tz).getTime();
