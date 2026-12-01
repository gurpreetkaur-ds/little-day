import { z } from "zod";
import { isDateString, isTimeString, isValidTimeZone } from "./dates";
import { isCurrency } from "./money";
import { isColorKey, isValidStickerRef, STICKER_POSITIONS } from "./stickers";

/** Shared Zod schemas — the server re-validates everything regardless of client checks. */

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .nullable()
    .transform((v) => (v ? v : null));

export const dateStr = z.string().refine(isDateString, "Invalid date");
export const timeStr = z.string().refine(isTimeString, "Invalid time");
export const optionalDate = z
  .union([dateStr, z.literal(""), z.null()])
  .optional()
  .transform((v) => (v ? v : null));
export const optionalTime = z
  .union([timeStr, z.literal(""), z.null()])
  .optional()
  .transform((v) => (v ? v : null));
export const timeZoneStr = z.string().max(64).refine(isValidTimeZone, "Unknown time zone");
export const currencyStr = z.string().length(3).toUpperCase().refine(isCurrency, "Unknown currency");
export const idStr = z.string().min(1).max(64);
export const colorStr = z
  .string()
  .optional()
  .nullable()
  .transform((v) => (v && isColorKey(v) ? v : null));
export const iconStr = z
  .string()
  .max(16)
  .optional()
  .nullable()
  .transform((v) => (v ? v : null));

export const stickerSchema = z.object({
  ref: z.string().max(80).refine(isValidStickerRef, "Unknown sticker"),
  size: z.enum(["sm", "md", "lg"]),
  position: z.enum(STICKER_POSITIONS),
});
export const stickersSchema = z.array(stickerSchema).max(4).default([]);

export const recurrenceSchema = z
  .object({
    freq: z.enum(["daily", "weekly", "monthly", "yearly"]),
    interval: z.coerce.number().int().min(1).max(99).default(1),
    until: optionalDate,
    count: z.coerce.number().int().min(1).max(999).optional().nullable(),
  })
  .nullable()
  .optional()
  .transform((v) => v ?? null);

export const taskInputSchema = z.object({
  title: z.string().trim().min(1, "Give your task a name").max(200),
  description: optionalText(4000),
  dueDate: optionalDate,
  dueTime: optionalTime,
  priority: z.enum(["low", "medium", "high"]).default("medium"),
  categoryId: idStr.optional().nullable().transform((v) => v || null),
  tags: z.array(z.string().trim().min(1).max(32)).max(10).default([]),
  color: colorStr,
  icon: iconStr,
  stickers: stickersSchema,
  recurrence: recurrenceSchema,
  remindMinutesBefore: z.coerce.number().int().min(0).max(10080).optional().nullable(),
  /** Repeat the reminder every N minutes until done: 30 min – 4 h. */
  remindEveryMinutes: z.coerce.number().int().min(30).max(240).optional().nullable(),
  subtasks: z
    .array(z.object({ id: idStr.optional(), title: z.string().trim().min(1).max(200), done: z.boolean().default(false) }))
    .max(50)
    .default([]),
});
export type TaskInput = z.input<typeof taskInputSchema>;

export const EVENT_KINDS = ["birthday", "meeting", "class", "appointment", "personal", "bill", "selfcare", "custom"] as const;

export const eventInputSchema = z
  .object({
    title: z.string().trim().min(1, "Give your event a name").max(200),
    description: optionalText(4000),
    kind: z.enum(EVENT_KINDS).default("personal"),
    customKind: optionalText(40),
    location: optionalText(200),
    allDay: z.boolean().default(false),
    startDate: dateStr,
    startTime: optionalTime,
    endDate: optionalDate,
    endTime: optionalTime,
    timeZone: timeZoneStr,
    recurrence: recurrenceSchema,
    reminders: z.array(z.coerce.number().int().min(0).max(40320)).max(5).default([]),
    color: colorStr,
    icon: iconStr,
    stickers: stickersSchema,
    notes: optionalText(4000),
    linkedTaskId: idStr.optional().nullable().transform((v) => v || null),
  })
  .superRefine((v, ctx) => {
    if (!v.allDay && !v.startTime) ctx.addIssue({ code: "custom", path: ["startTime"], message: "Add a start time or make it all-day" });
    const end = v.endDate ?? v.startDate;
    if (end < v.startDate) ctx.addIssue({ code: "custom", path: ["endDate"], message: "End must be after start" });
    if (!v.allDay && end === v.startDate && v.endTime && v.startTime && v.endTime < v.startTime)
      ctx.addIssue({ code: "custom", path: ["endTime"], message: "End must be after start" });
  });
export type EventInput = z.input<typeof eventInputSchema>;

export const transactionInputSchema = z.object({
  type: z.enum(["income", "expense"]),
  title: z.string().trim().min(1, "Add a short title").max(120),
  amount: z.string().trim().min(1, "Enter an amount").max(32),
  currency: currencyStr,
  occurredOn: dateStr,
  categoryId: idStr.optional().nullable().transform((v) => v || null),
  accountId: idStr.optional().nullable().transform((v) => v || null),
  paymentMethod: z.enum(["card", "cash", "bank_transfer", "mobile", "other"]).optional().nullable().transform((v) => v ?? null),
  notes: optionalText(1000),
  icon: iconStr,
  stickers: stickersSchema,
  isRecurring: z.boolean().default(false),
  recurrence: recurrenceSchema,
});
export type TransactionInput = z.input<typeof transactionInputSchema>;

export const journalInputSchema = z.object({
  kind: z.enum(["journal", "gratitude", "win", "note", "memory"]).default("journal"),
  title: optionalText(120),
  body: z.string().trim().min(1, "Write something first").max(10000),
  icon: iconStr,
  stickers: stickersSchema,
});

export const PAYMENT_METHODS = {
  card: "Card",
  cash: "Cash",
  bank_transfer: "Bank transfer",
  mobile: "Mobile wallet",
  other: "Other",
} as const;
