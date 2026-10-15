import { TZDate } from "@date-fns/tz";

/**
 * Calendar dates are passed around as "YYYY-MM-DD" strings and times as "HH:mm".
 * Date-only arithmetic is done in UTC so it never shifts across DST boundaries;
 * conversion to real instants happens only via `zonedToUtc` with an IANA time zone.
 */

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

export const isDateString = (s: unknown): s is string =>
  typeof s === "string" && DATE_RE.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`));
export const isTimeString = (s: unknown): s is string => typeof s === "string" && TIME_RE.test(s);

export function isValidTimeZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

export function toDateString(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function parts(s: string): [number, number, number] {
  const [y, m, d] = s.split("-").map(Number);
  return [y, m, d];
}

export function dateInTz(instant: Date, tz: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(instant);
}

export function timeInTz(instant: Date, tz: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: tz,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(instant);
}

export const todayInTz = (tz: string) => dateInTz(new Date(), tz);

export function addDays(s: string, n: number): string {
  const [y, m, d] = parts(s);
  return toDateString(new Date(Date.UTC(y, m - 1, d + n)));
}

export function daysInMonth(year: number, month1: number): number {
  return new Date(Date.UTC(year, month1, 0)).getUTCDate();
}

/** Adds months, clamping to the last valid day (Jan 31 + 1 month → Feb 28/29). */
export function addMonths(s: string, n: number, anchorDay?: number): string {
  const [y, m, d] = parts(s);
  const total = y * 12 + (m - 1) + n;
  const ny = Math.floor(total / 12);
  const nm = (total % 12) + 1;
  const day = Math.min(anchorDay ?? d, daysInMonth(ny, nm));
  return `${ny}-${String(nm).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function diffDays(a: string, b: string): number {
  const [y1, m1, d1] = parts(a);
  const [y2, m2, d2] = parts(b);
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86_400_000);
}

/** 0 = Sunday … 6 = Saturday */
export function weekday(s: string): number {
  const [y, m, d] = parts(s);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export function startOfWeek(s: string, weekStartsOn = 1): string {
  const diff = (weekday(s) - weekStartsOn + 7) % 7;
  return addDays(s, -diff);
}

export function monthOf(s: string): string {
  return s.slice(0, 7);
}

export function monthBounds(month: string): { start: string; end: string } {
  const [y, m] = month.split("-").map(Number);
  return {
    start: `${month}-01`,
    end: `${month}-${String(daysInMonth(y, m)).padStart(2, "0")}`,
  };
}

export function shiftMonth(month: string, n: number): string {
  return addMonths(`${month}-01`, n).slice(0, 7);
}

/** Converts a wall-clock date + time in an IANA zone to a UTC instant (DST-aware). */
export function zonedToUtc(dateStr: string, time: string | null | undefined, tz: string): Date {
  const [y, m, d] = parts(dateStr);
  const [hh, mm] = (time ?? "00:00").split(":").map(Number);
  return new Date(new TZDate(y, m - 1, d, hh, mm, 0, 0, tz).getTime());
}

export function formatDateLabel(s: string, opts: Intl.DateTimeFormatOptions = {}, locale = "en-US") {
  const [y, m, d] = parts(s);
  return new Intl.DateTimeFormat(locale, { timeZone: "UTC", ...opts }).format(
    new Date(Date.UTC(y, m - 1, d)),
  );
}

export function formatTimeLabel(t: string, locale = "en-US") {
  const [hh, mm] = t.split(":").map(Number);
  return new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit", timeZone: "UTC" }).format(
    new Date(Date.UTC(2000, 0, 1, hh, mm)),
  );
}

export function relativeDayLabel(s: string, today: string): string {
  const diff = diffDays(today, s);
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  if (diff === -1) return "Yesterday";
  if (diff > 1 && diff < 7) return formatDateLabel(s, { weekday: "long" });
  return formatDateLabel(s, { month: "short", day: "numeric" });
}

export function greetingFor(hour: number): string {
  if (hour < 5) return "Good night";
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  if (hour < 22) return "Good evening";
  return "Good night";
}
