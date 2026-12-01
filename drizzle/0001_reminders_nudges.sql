ALTER TABLE "notification_preference" ADD COLUMN "task_nudges" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "notification_preference" ADD COLUMN "nudge_every_hours" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "notification_preference" ADD COLUMN "nudge_start" text DEFAULT '09:00' NOT NULL;--> statement-breakpoint
ALTER TABLE "notification_preference" ADD COLUMN "nudge_end" text DEFAULT '21:00' NOT NULL;--> statement-breakpoint
ALTER TABLE "notification_preference" ADD COLUMN "nudge_upcoming" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "notification_preference" ADD COLUMN "nudge_pending" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "notification_preference" ADD COLUMN "nudge_overdue" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "task" ADD COLUMN "remind_every_minutes" integer;