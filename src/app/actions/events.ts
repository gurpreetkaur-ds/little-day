"use server";

import { z } from "zod";
import { dateStr, type EventInput } from "@/lib/validation";
import * as events from "@/server/services/events";
import { getPreferences } from "@/server/services/preferences";
import { run } from "./run";

const id = z.string().min(1).max(64);

export async function createEventAction(input: EventInput) {
  return run((userId, db) => events.createEvent(db, userId, input));
}

export async function updateEventAction(eventId: string, input: EventInput) {
  return run((userId, db) => events.updateEvent(db, userId, id.parse(eventId), input));
}

export async function deleteEventAction(eventId: string, occurrenceDate?: string) {
  return run((userId, db) =>
    events.deleteEvent(db, userId, id.parse(eventId), occurrenceDate ? dateStr.parse(occurrenceDate) : undefined),
  );
}

export async function duplicateEventAction(eventId: string) {
  return run((userId, db) => events.duplicateEvent(db, userId, id.parse(eventId)));
}

export async function rescheduleEventAction(eventId: string, newDate: string, occurrenceDate?: string) {
  return run((userId, db) =>
    events.rescheduleEvent(db, userId, id.parse(eventId), dateStr.parse(newDate), occurrenceDate ? dateStr.parse(occurrenceDate) : undefined),
  );
}

export async function acceptBillReminderAction(transactionId: string) {
  return run(async (userId, db) => {
    const prefs = await getPreferences(db, userId);
    return events.acceptBillReminder(db, userId, id.parse(transactionId), prefs.timeZone);
  });
}
