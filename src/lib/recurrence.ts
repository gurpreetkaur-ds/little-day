import type { Recurrence } from "@/db/schema";
import { addDays, addMonths, diffDays, zonedToUtc } from "./dates";

/**
 * Occurrence expansion for recurring events.
 *
 * Events are stored once, with a wall-clock start (date + time) in an IANA time zone and a
 * recurrence rule. Occurrences are computed at read time for the visible range, which means:
 *  - editing a series never leaves stale duplicate rows behind;
 *  - "9:00 every Monday" stays 9:00 local across daylight-saving transitions, because each
 *    occurrence's wall-clock time is converted to UTC independently.
 * Monthly/yearly rules on the 29th–31st clamp to the last day of shorter months.
 */

export type ExpandableEvent = {
  id: string;
  startDate: string;
  startTime: string | null;
  endDate: string | null;
  endTime: string | null;
  allDay: boolean;
  timeZone: string;
  recurrence: Recurrence | null;
  exDates: string[];
};

export type Occurrence = {
  eventId: string;
  /** Occurrence date (YYYY-MM-DD, local to the event's zone) */
  date: string;
  endDate: string;
  startsAt: Date;
  endsAt: Date;
  /** 0-based index within the series */
  index: number;
};

const MAX_OCCURRENCES = 2000;

export function nthOccurrenceDate(startDate: string, rule: Recurrence, n: number): string {
  const interval = Math.max(1, rule.interval || 1);
  const anchorDay = Number(startDate.slice(8, 10));
  switch (rule.freq) {
    case "daily":
      return addDays(startDate, n * interval);
    case "weekly":
      return addDays(startDate, n * interval * 7);
    case "monthly":
      return addMonths(startDate, n * interval, anchorDay);
    case "yearly":
      return addMonths(startDate, n * interval * 12, anchorDay);
  }
}

/** Next date strictly after `from` in a recurrence (used for recurring tasks). */
export function nextDate(from: string, rule: Recurrence): string {
  return nthOccurrenceDate(from, rule, 1);
}

function firstIndexOnOrAfter(startDate: string, rule: Recurrence, target: string): number {
  const gap = diffDays(startDate, target);
  if (gap <= 0) return 0;
  const interval = Math.max(1, rule.interval || 1);
  switch (rule.freq) {
    case "daily":
      return Math.floor(gap / interval);
    case "weekly":
      return Math.floor(gap / (7 * interval));
    case "monthly":
      return Math.max(0, Math.floor(gap / (31 * interval)) - 1);
    case "yearly":
      return Math.max(0, Math.floor(gap / (366 * interval)) - 1);
  }
}

export function expandOccurrences(ev: ExpandableEvent, rangeStart: string, rangeEnd: string): Occurrence[] {
  const durationDays = ev.endDate ? Math.max(0, diffDays(ev.startDate, ev.endDate)) : 0;
  const ex = new Set(ev.exDates);
  const make = (date: string, index: number): Occurrence => {
    const endDate = addDays(date, durationDays);
    const startsAt = zonedToUtc(date, ev.allDay ? null : ev.startTime, ev.timeZone);
    let endsAt = ev.allDay
      ? zonedToUtc(addDays(endDate, 1), null, ev.timeZone)
      : zonedToUtc(endDate, ev.endTime ?? ev.startTime, ev.timeZone);
    if (endsAt < startsAt) endsAt = startsAt;
    return { eventId: ev.id, date, endDate, startsAt, endsAt, index };
  };

  const rule = ev.recurrence;
  if (!rule) {
    const endDate = addDays(ev.startDate, durationDays);
    const overlaps = ev.startDate <= rangeEnd && endDate >= rangeStart;
    return overlaps && !ex.has(ev.startDate) ? [make(ev.startDate, 0)] : [];
  }

  const out: Occurrence[] = [];
  // Start a little before the range so multi-day occurrences that began earlier are included.
  let i = firstIndexOnOrAfter(ev.startDate, rule, addDays(rangeStart, -durationDays));
  for (let guard = 0; guard < MAX_OCCURRENCES; guard++, i++) {
    if (rule.count && i >= rule.count) break;
    const date = nthOccurrenceDate(ev.startDate, rule, i);
    if (rule.until && date > rule.until) break;
    if (date > rangeEnd) break;
    const end = addDays(date, durationDays);
    if (end >= rangeStart && !ex.has(date)) out.push(make(date, i));
  }
  return out;
}

export function describeRecurrence(rule: Recurrence | null | undefined): string {
  if (!rule) return "Does not repeat";
  const every = rule.interval > 1 ? `Every ${rule.interval} ` : "Every ";
  const unit = { daily: "day", weekly: "week", monthly: "month", yearly: "year" }[rule.freq];
  let s = rule.interval > 1 ? `${every}${unit}s` : `${every}${unit}`;
  if (rule.count) s += `, ${rule.count} times`;
  if (rule.until) s += `, until ${rule.until}`;
  return s;
}
