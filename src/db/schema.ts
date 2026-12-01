import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  customType,
  date,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  real,
  text,
  timestamp,
  unique,
  uniqueIndex,
} from "drizzle-orm/pg-core";

/* ------------------------------------------------------------------ */
/* Shared column helpers                                               */
/* ------------------------------------------------------------------ */

const id = () =>
  text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID());

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

/** Money is always stored as integer minor units (cents, pence, yen…). */
const money = (name: string) => bigint(name, { mode: "number" });

const bytea = customType<{ data: Buffer; driverData: Buffer | Uint8Array }>({
  dataType: () => "bytea",
  fromDriver: (v) => (Buffer.isBuffer(v) ? v : Buffer.from(v)),
});

/** A sticker placed on a card: library sticker ("lib:flower") or uploaded ("custom:<uuid>"). */
export type StickerPlacement = {
  ref: string;
  size: "sm" | "md" | "lg";
  position: "top-right" | "top-left" | "bottom-right" | "bottom-left";
};

export type Recurrence = {
  freq: "daily" | "weekly" | "monthly" | "yearly";
  interval: number;
  /** Inclusive last date (YYYY-MM-DD) */
  until?: string | null;
  count?: number | null;
};

/* ------------------------------------------------------------------ */
/* Auth (Better Auth)                                                  */
/* ------------------------------------------------------------------ */

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    token: text("token").notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (t) => [index("session_user_idx").on(t.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("account_user_idx").on(t.userId)],
);

export const verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("verification_identifier_idx").on(t.identifier)],
);

/** Better Auth database-backed rate limiting (works across serverless instances). */
export const rateLimit = pgTable("rate_limit", {
  id: text("id").primaryKey(),
  key: text("key").notNull().unique(),
  count: integer("count").notNull(),
  lastRequest: bigint("last_request", { mode: "number" }).notNull(),
});

/** Fixed-window limiter for app endpoints (AI, uploads). */
export const apiRateLimit = pgTable("api_rate_limit", {
  key: text("key").primaryKey(),
  windowStart: timestamp("window_start", { withTimezone: true }).notNull(),
  count: integer("count").notNull(),
});

/* ------------------------------------------------------------------ */
/* Preferences                                                         */
/* ------------------------------------------------------------------ */

export const userPreference = pgTable("user_preference", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  palette: text("palette").notNull().default("blush"),
  colorMode: text("color_mode").notNull().default("system"),
  currency: text("currency").notNull().default("USD"),
  timeZone: text("time_zone").notNull().default("UTC"),
  weekStartsOn: integer("week_starts_on").notNull().default(1),
  waterGoal: integer("water_goal").notNull().default(8),
  monthlyIncomeTarget: money("monthly_income_target"),
  aiEnabled: boolean("ai_enabled").notNull().default(false),
  aiConsentAt: timestamp("ai_consent_at", { withTimezone: true }),
  moodTrendsEnabled: boolean("mood_trends_enabled").notNull().default(true),
  saveCalculatorHistory: boolean("save_calculator_history").notNull().default(true),
  ...timestamps,
});

export const notificationPreference = pgTable("notification_preference", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  enabled: boolean("enabled").notNull().default(false),
  taskReminders: boolean("task_reminders").notNull().default(true),
  eventReminders: boolean("event_reminders").notNull().default(true),
  dailyQuote: boolean("daily_quote").notNull().default(false),
  dailyQuoteTime: text("daily_quote_time").notNull().default("09:00"),
  breakReminders: boolean("break_reminders").notNull().default(true),
  breakIntervalMinutes: integer("break_interval_minutes").notNull().default(50),
  budgetWarnings: boolean("budget_warnings").notNull().default(true),
  /** Hourly task check-ins: a gentle summary of upcoming / due-today / overdue tasks. */
  taskNudges: boolean("task_nudges").notNull().default(false),
  /** Hours between check-ins (1–6). */
  nudgeEveryHours: integer("nudge_every_hours").notNull().default(1),
  /** Active window (wall-clock "HH:MM" in the user's time zone). Repeating task reminders respect it too. */
  nudgeStart: text("nudge_start").notNull().default("09:00"),
  nudgeEnd: text("nudge_end").notNull().default("21:00"),
  nudgeUpcoming: boolean("nudge_upcoming").notNull().default(true),
  nudgePending: boolean("nudge_pending").notNull().default(true),
  nudgeOverdue: boolean("nudge_overdue").notNull().default(true),
  ...timestamps,
});

/* ------------------------------------------------------------------ */
/* Organisation: categories, tags, stickers                            */
/* ------------------------------------------------------------------ */

export const category = pgTable(
  "category",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    /** task | finance | event */
    kind: text("kind").notNull(),
    name: text("name").notNull(),
    color: text("color").notNull().default("blush"),
    icon: text("icon"),
    ...timestamps,
  },
  (t) => [unique("category_user_kind_name").on(t.userId, t.kind, t.name)],
);

export const tag = pgTable(
  "tag",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique("tag_user_name").on(t.userId, t.name)],
);

export const customSticker = pgTable(
  "custom_sticker",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    mime: text("mime").notNull(),
    byteSize: integer("byte_size").notNull(),
    data: bytea("data").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("custom_sticker_user_idx").on(t.userId)],
);

export const favoriteSticker = pgTable(
  "favorite_sticker",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    ref: text("ref").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.ref] })],
);

/* ------------------------------------------------------------------ */
/* Tasks                                                               */
/* ------------------------------------------------------------------ */

export const task = pgTable(
  "task",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description"),
    dueDate: date("due_date", { mode: "string" }),
    dueTime: text("due_time"),
    priority: text("priority").notNull().default("medium"),
    categoryId: text("category_id").references(() => category.id, { onDelete: "set null" }),
    color: text("color"),
    icon: text("icon"),
    stickers: jsonb("stickers").$type<StickerPlacement[]>().notNull().default([]),
    status: text("status").notNull().default("open"),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
    sortOrder: doublePrecision("sort_order").notNull().default(0),
    recurrence: jsonb("recurrence").$type<Recurrence | null>(),
    /** Shared by every instance of a recurring task. */
    seriesId: text("series_id"),
    remindMinutesBefore: integer("remind_minutes_before"),
    /** Repeat the reminder every N minutes until the task is done (null = once). */
    remindEveryMinutes: integer("remind_every_minutes"),
    ...timestamps,
  },
  (t) => [
    index("task_user_status_due_idx").on(t.userId, t.status, t.dueDate),
    index("task_user_sort_idx").on(t.userId, t.sortOrder),
    // Prevents a recurring series from spawning the same instance twice.
    uniqueIndex("task_series_due_unique")
      .on(t.seriesId, t.dueDate)
      .where(sql`${t.seriesId} is not null`),
  ],
);

export const subtask = pgTable(
  "subtask",
  {
    id: id(),
    taskId: text("task_id")
      .notNull()
      .references(() => task.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    done: boolean("done").notNull().default(false),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [index("subtask_task_idx").on(t.taskId)],
);

export const taskTag = pgTable(
  "task_tag",
  {
    taskId: text("task_id")
      .notNull()
      .references(() => task.id, { onDelete: "cascade" }),
    tagId: text("tag_id")
      .notNull()
      .references(() => tag.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.taskId, t.tagId] })],
);

/* ------------------------------------------------------------------ */
/* Calendar                                                            */
/* ------------------------------------------------------------------ */

export const event = pgTable(
  "event",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description"),
    /** birthday | meeting | class | appointment | personal | bill | selfcare | custom */
    kind: text("kind").notNull().default("personal"),
    customKind: text("custom_kind"),
    location: text("location"),
    allDay: boolean("all_day").notNull().default(false),
    /** Wall-clock start/end in `timeZone`. Occurrences are expanded at read time. */
    startDate: date("start_date", { mode: "string" }).notNull(),
    startTime: text("start_time"),
    endDate: date("end_date", { mode: "string" }),
    endTime: text("end_time"),
    timeZone: text("time_zone").notNull(),
    /** UTC instant of the first occurrence, for ordering and indexing. */
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    recurrence: jsonb("recurrence").$type<Recurrence | null>(),
    exDates: jsonb("ex_dates").$type<string[]>().notNull().default([]),
    color: text("color"),
    icon: text("icon"),
    stickers: jsonb("stickers").$type<StickerPlacement[]>().notNull().default([]),
    notes: text("notes"),
    linkedTaskId: text("linked_task_id").references(() => task.id, { onDelete: "set null" }),
    sourceTransactionId: text("source_transaction_id").references(() => financeTransaction.id, {
      onDelete: "set null",
    }),
    ...timestamps,
  },
  (t) => [
    index("event_user_start_idx").on(t.userId, t.startDate),
    uniqueIndex("event_source_tx_unique")
      .on(t.userId, t.sourceTransactionId)
      .where(sql`${t.sourceTransactionId} is not null`),
  ],
);

export const reminder = pgTable(
  "reminder",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    eventId: text("event_id").references(() => event.id, { onDelete: "cascade" }),
    minutesBefore: integer("minutes_before").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique("reminder_event_minutes").on(t.eventId, t.minutesBefore)],
);

/* ------------------------------------------------------------------ */
/* Finance                                                             */
/* ------------------------------------------------------------------ */

export const financeAccount = pgTable(
  "finance_account",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    /** cash | checking | savings | credit | other — manual only; no bank linking. */
    type: text("type").notNull().default("checking"),
    currency: text("currency").notNull(),
    openingBalanceMinor: money("opening_balance_minor").notNull().default(0),
    /** Reserved for a future authorised data-provider integration (e.g. Plaid item id). */
    externalProvider: text("external_provider"),
    externalRef: text("external_ref"),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [index("finance_account_user_idx").on(t.userId)],
);

export const financeTransaction = pgTable(
  "finance_transaction",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accountId: text("account_id").references(() => financeAccount.id, { onDelete: "set null" }),
    /** income | expense */
    type: text("type").notNull(),
    title: text("title").notNull(),
    /** Always positive; `type` carries the direction. */
    amountMinor: money("amount_minor").notNull(),
    currency: text("currency").notNull(),
    occurredOn: date("occurred_on", { mode: "string" }).notNull(),
    categoryId: text("category_id").references(() => category.id, { onDelete: "set null" }),
    paymentMethod: text("payment_method"),
    notes: text("notes"),
    icon: text("icon"),
    stickers: jsonb("stickers").$type<StickerPlacement[]>().notNull().default([]),
    isRecurring: boolean("is_recurring").notNull().default(false),
    recurrence: jsonb("recurrence").$type<Recurrence | null>(),
    ...timestamps,
  },
  (t) => [
    index("finance_tx_user_date_idx").on(t.userId, t.occurredOn),
    index("finance_tx_user_category_idx").on(t.userId, t.categoryId),
  ],
);

export const budget = pgTable(
  "budget",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    /** null = overall monthly budget */
    categoryId: text("category_id").references(() => category.id, { onDelete: "cascade" }),
    amountMinor: money("amount_minor").notNull(),
    currency: text("currency").notNull(),
    ...timestamps,
  },
  (t) => [unique("budget_user_category").on(t.userId, t.categoryId).nullsNotDistinct()],
);

export const savingsGoal = pgTable(
  "savings_goal",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    icon: text("icon"),
    targetMinor: money("target_minor").notNull(),
    savedMinor: money("saved_minor").notNull().default(0),
    currency: text("currency").notNull(),
    ...timestamps,
  },
  (t) => [index("savings_goal_user_idx").on(t.userId)],
);

export const calcHistory = pgTable(
  "calc_history",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    expression: text("expression").notNull(),
    result: text("result").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("calc_history_user_idx").on(t.userId, t.createdAt)],
);

/* ------------------------------------------------------------------ */
/* Self-care & reflection                                              */
/* ------------------------------------------------------------------ */

export const moodCheckin = pgTable(
  "mood_checkin",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    day: date("day", { mode: "string" }).notNull(),
    mood: integer("mood").notNull(),
    energy: integer("energy"),
    sleepHours: real("sleep_hours"),
    ...timestamps,
  },
  (t) => [unique("mood_user_day").on(t.userId, t.day)],
);

export const waterLog = pgTable(
  "water_log",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    day: date("day", { mode: "string" }).notNull(),
    glasses: integer("glasses").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.userId, t.day] })],
);

export const journalEntry = pgTable(
  "journal_entry",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    /** journal | gratitude | win | note */
    kind: text("kind").notNull().default("journal"),
    title: text("title"),
    body: text("body").notNull(),
    icon: text("icon"),
    stickers: jsonb("stickers").$type<StickerPlacement[]>().notNull().default([]),
    ...timestamps,
  },
  (t) => [index("journal_user_kind_idx").on(t.userId, t.kind, t.createdAt)],
);

/** Stores only the derived label — never the analysed text. */
export const sentimentResult = pgTable(
  "sentiment_result",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    journalEntryId: text("journal_entry_id").references(() => journalEntry.id, {
      onDelete: "cascade",
    }),
    label: text("label").notNull(),
    confidence: real("confidence").notNull(),
    source: text("source").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("sentiment_user_idx").on(t.userId, t.createdAt)],
);

export const selfCareGoal = pgTable(
  "self_care_goal",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    icon: text("icon"),
    lastDoneOn: date("last_done_on", { mode: "string" }),
    ...timestamps,
  },
  (t) => [index("self_care_goal_user_idx").on(t.userId)],
);

export const favoriteQuote = pgTable(
  "favorite_quote",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    quoteId: text("quote_id").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.quoteId] })],
);
