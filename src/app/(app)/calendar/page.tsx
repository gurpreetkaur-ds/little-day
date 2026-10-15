import { PageHeader } from "@/components/app/primitives";
import { CalendarView, type ClientOccurrence } from "@/components/calendar/calendar-view";
import { db } from "@/db";
import { addDays, dateInTz, isDateString, startOfWeek, timeInTz, todayInTz } from "@/lib/dates";
import { requireUser } from "@/server/auth-guard";
import { billReminderSuggestions, listOccurrences, upcomingBirthdays } from "@/server/services/events";
import { getPreferences } from "@/server/services/preferences";
import { tasksInRange } from "@/server/services/tasks";

export const metadata = { title: "Calendar" };

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function CalendarPage(props: PageProps<"/calendar">) {
  const sp = await props.searchParams;
  const user = await requireUser();
  const prefs = await getPreferences(db, user.id);
  const today = todayInTz(prefs.timeZone);
  const view = (["month", "week", "day", "agenda"].includes(one(sp.view)) ? one(sp.view) : "month") as "month";
  const date = isDateString(one(sp.date)) ? one(sp.date) : today;

  let rangeStart: string;
  let rangeEnd: string;
  if (view === "month") {
    rangeStart = startOfWeek(`${date.slice(0, 7)}-01`, prefs.weekStartsOn);
    rangeEnd = addDays(rangeStart, 41);
  } else if (view === "week") {
    rangeStart = startOfWeek(date, prefs.weekStartsOn);
    rangeEnd = addDays(rangeStart, 6);
  } else if (view === "day") {
    rangeStart = rangeEnd = date;
  } else {
    rangeStart = date;
    rangeEnd = addDays(date, 30);
  }

  const [occ, tasks, birthdays, bills] = await Promise.all([
    listOccurrences(db, user.id, rangeStart, rangeEnd),
    tasksInRange(db, user.id, rangeStart, rangeEnd),
    upcomingBirthdays(db, user.id, today, 60),
    billReminderSuggestions(db, user.id),
  ]);

  // Display times in the viewer's zone (events keep their own zone for recurrence math).
  const occurrences: ClientOccurrence[] = occ.map((o) => ({
    key: `${o.eventId}:${o.date}`,
    occurrenceDate: o.date,
    date: o.event.allDay ? o.date : dateInTz(o.startsAt, prefs.timeZone),
    endDate: o.endDate,
    start: o.event.allDay ? null : timeInTz(o.startsAt, prefs.timeZone),
    end: o.event.allDay ? null : timeInTz(o.endsAt, prefs.timeZone),
    event: {
      id: o.event.id,
      title: o.event.title,
      description: o.event.description,
      kind: o.event.kind as ClientOccurrence["event"]["kind"],
      customKind: o.event.customKind,
      location: o.event.location,
      allDay: o.event.allDay,
      startDate: o.event.startDate,
      startTime: o.event.startTime,
      endDate: o.event.endDate,
      endTime: o.event.endTime,
      timeZone: o.event.timeZone,
      recurrence: o.event.recurrence ?? null,
      color: o.event.color,
      icon: o.event.icon,
      stickers: o.event.stickers,
      notes: o.event.notes,
      linkedTaskId: o.event.linkedTaskId,
      reminders: o.reminders,
    },
  }));

  return (
    <>
      <PageHeader title="Calendar" sticker="sun" subtitle="Plans, birthdays and little reminders." />
      <CalendarView
        view={view}
        date={date}
        rangeStart={rangeStart}
        rangeEnd={rangeEnd}
        occurrences={occurrences.map((o) => ({ ...o, endDate: o.endDate < o.date ? o.date : o.endDate }))}
        tasks={tasks}
        birthdays={birthdays}
        billSuggestions={bills}
      />
    </>
  );
}
