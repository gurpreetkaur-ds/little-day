import { describe, expect, it } from "vitest";
import { addMonths, zonedToUtc } from "@/lib/dates";
import { expandOccurrences, nextDate, type ExpandableEvent } from "@/lib/recurrence";

const base: ExpandableEvent = {
  id: "e1",
  startDate: "2026-03-02",
  startTime: "09:00",
  endDate: "2026-03-02",
  endTime: "10:00",
  allDay: false,
  timeZone: "America/New_York",
  recurrence: { freq: "weekly", interval: 1 },
  exDates: [],
};

describe("recurrence", () => {
  it("keeps local wall-clock time across a DST transition", () => {
    // US DST starts 2026-03-08.
    const occ = expandOccurrences(base, "2026-03-01", "2026-03-20");
    expect(occ.map((o) => o.date)).toEqual(["2026-03-02", "2026-03-09", "2026-03-16"]);
    expect(occ[0].startsAt.toISOString()).toBe("2026-03-02T14:00:00.000Z"); // EST, UTC-5
    expect(occ[1].startsAt.toISOString()).toBe("2026-03-09T13:00:00.000Z"); // EDT, UTC-4
  });

  it("only expands within the requested range and honours exDates/count/until", () => {
    const far = expandOccurrences(base, "2030-01-01", "2030-01-31");
    expect(far.map((o) => o.date)).toEqual(["2030-01-07", "2030-01-14", "2030-01-21", "2030-01-28"]);
    expect(far.every((o) => o.startsAt.getUTCHours() === 14)).toBe(true);

    const ex = expandOccurrences({ ...base, exDates: ["2026-03-09"] }, "2026-03-01", "2026-03-20");
    expect(ex.map((o) => o.date)).toEqual(["2026-03-02", "2026-03-16"]);

    const counted = expandOccurrences({ ...base, recurrence: { freq: "weekly", interval: 1, count: 2 } }, "2026-01-01", "2026-12-31");
    expect(counted).toHaveLength(2);

    const until = expandOccurrences({ ...base, recurrence: { freq: "daily", interval: 1, until: "2026-03-04" } }, "2026-01-01", "2026-12-31");
    expect(until.map((o) => o.date)).toEqual(["2026-03-02", "2026-03-03", "2026-03-04"]);
  });

  it("is deterministic — expanding twice yields identical occurrences (no duplicates)", () => {
    const a = expandOccurrences(base, "2026-03-01", "2026-04-30");
    const b = expandOccurrences(base, "2026-03-01", "2026-04-30");
    expect(a).toEqual(b);
    expect(new Set(a.map((o) => o.date)).size).toBe(a.length);
  });

  it("clamps monthly and yearly rules to short months", () => {
    expect(addMonths("2026-01-31", 1)).toBe("2026-02-28");
    const monthly = expandOccurrences(
      { ...base, startDate: "2026-01-31", endDate: null, recurrence: { freq: "monthly", interval: 1 } },
      "2026-01-01",
      "2026-04-30",
    );
    expect(monthly.map((o) => o.date)).toEqual(["2026-01-31", "2026-02-28", "2026-03-31", "2026-04-30"]);
    const birthday = expandOccurrences(
      { ...base, startDate: "2024-02-29", allDay: true, startTime: null, endDate: null, recurrence: { freq: "yearly", interval: 1 } },
      "2025-01-01",
      "2028-12-31",
    );
    expect(birthday.map((o) => o.date)).toEqual(["2025-02-28", "2026-02-28", "2027-02-28", "2028-02-29"]);
  });

  it("handles single events and next dates for recurring tasks", () => {
    const single = { ...base, recurrence: null };
    expect(expandOccurrences(single, "2026-03-01", "2026-03-31")).toHaveLength(1);
    expect(expandOccurrences(single, "2026-04-01", "2026-04-30")).toHaveLength(0);
    expect(nextDate("2026-12-31", { freq: "daily", interval: 1 })).toBe("2027-01-01");
    expect(nextDate("2026-01-05", { freq: "weekly", interval: 2 })).toBe("2026-01-19");
  });

  it("converts zoned wall-clock times to UTC", () => {
    expect(zonedToUtc("2026-07-01", "12:00", "Asia/Kolkata").toISOString()).toBe("2026-07-01T06:30:00.000Z");
    expect(zonedToUtc("2026-07-01", "12:00", "UTC").toISOString()).toBe("2026-07-01T12:00:00.000Z");
  });
});
