"use client";

import { Plus, X } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { createEventAction, updateEventAction } from "@/app/actions/events";
import { useAppData } from "@/components/app/app-data";
import { ResponsiveDialog } from "@/components/app/dialogs";
import { Field, NativeSelect } from "@/components/app/primitives";
import { ColorPicker, EmojiPicker, StickerPicker } from "@/components/stickers/pickers";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { StickerTextarea } from "@/components/stickers/inline-stickers";
import type { Recurrence, StickerPlacement } from "@/db/schema";
import { EVENT_KINDS } from "@/lib/validation";

export const EVENT_KIND_META: Record<(typeof EVENT_KINDS)[number], { label: string; icon: string; color: string }> = {
  birthday: { label: "Birthday", icon: "🎂", color: "blush" },
  meeting: { label: "Meeting", icon: "☕", color: "sky" },
  class: { label: "Class", icon: "✏️", color: "lavender" },
  appointment: { label: "Appointment", icon: "🩺", color: "sage" },
  personal: { label: "Personal", icon: "🌷", color: "peach" },
  bill: { label: "Bill payment", icon: "🧾", color: "butter" },
  selfcare: { label: "Self-care", icon: "🛁", color: "lavender" },
  custom: { label: "Custom", icon: "✨", color: "stone" },
};

export type EventDraft = {
  id?: string;
  title: string;
  description: string;
  kind: (typeof EVENT_KINDS)[number];
  customKind: string;
  location: string;
  allDay: boolean;
  startDate: string;
  startTime: string;
  endDate: string;
  endTime: string;
  timeZone: string;
  recurrence: Recurrence | null;
  reminders: number[];
  color: string | null;
  icon: string | null;
  stickers: StickerPlacement[];
  notes: string;
  linkedTaskId: string;
};

export function emptyEventDraft(partial: Partial<EventDraft> & { startDate: string; timeZone: string }): EventDraft {
  return {
    title: "",
    description: "",
    kind: "personal",
    customKind: "",
    location: "",
    allDay: false,
    startTime: "09:00",
    endDate: partial.startDate,
    endTime: "10:00",
    recurrence: null,
    reminders: [30],
    color: null,
    icon: null,
    stickers: [],
    notes: "",
    linkedTaskId: "",
    ...partial,
  };
}

const REMINDERS = [
  { v: 0, l: "At start" },
  { v: 10, l: "10 min before" },
  { v: 30, l: "30 min before" },
  { v: 60, l: "1 hour before" },
  { v: 1440, l: "1 day before" },
  { v: 10080, l: "1 week before" },
];

export function EventEditor({ open, onOpenChange, initial }: { open: boolean; onOpenChange: (o: boolean) => void; initial: EventDraft }) {
  const { tasks } = useAppData();
  const [d, setD] = useState<EventDraft>(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const set = <K extends keyof EventDraft>(k: K, v: EventDraft[K]) => setD((x) => ({ ...x, [k]: v }));

  function changeKind(kind: EventDraft["kind"]) {
    setD((x) => ({
      ...x,
      kind,
      icon: x.icon ?? EVENT_KIND_META[kind].icon,
      color: x.color ?? EVENT_KIND_META[kind].color,
      allDay: kind === "birthday" || kind === "bill" ? true : x.allDay,
      recurrence: kind === "birthday" && !x.recurrence ? { freq: "yearly", interval: 1 } : x.recurrence,
      stickers: kind === "birthday" && x.stickers.length === 0 ? [{ ref: "lib:cake", size: "md", position: "top-right" }] : x.stickers,
    }));
  }

  function save(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const payload = {
      title: d.title,
      description: d.description,
      kind: d.kind,
      customKind: d.customKind,
      location: d.location,
      allDay: d.allDay,
      startDate: d.startDate,
      startTime: d.allDay ? null : d.startTime,
      endDate: d.endDate || d.startDate,
      endTime: d.allDay ? null : d.endTime,
      timeZone: d.timeZone,
      recurrence: d.recurrence,
      reminders: d.reminders,
      color: d.color,
      icon: d.icon,
      stickers: d.stickers,
      notes: d.notes,
      linkedTaskId: d.linkedTaskId || null,
    };
    start(async () => {
      const r = d.id ? await updateEventAction(d.id, payload) : await createEventAction(payload);
      if (!r.ok) return setError(r.error);
      toast.success(d.id ? "Event updated" : "Added to your calendar");
      onOpenChange(false);
    });
  }

  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange} title={d.id ? "Edit event" : "New event"}>
      <form onSubmit={save} className="grid gap-4">
        <div className="no-scrollbar -mx-5 flex gap-1.5 overflow-x-auto px-5" role="radiogroup" aria-label="Event type">
          {EVENT_KINDS.map((k) => (
            <button
              key={k}
              type="button"
              role="radio"
              aria-checked={d.kind === k}
              data-tone={EVENT_KIND_META[k].color}
              onClick={() => changeKind(k)}
              className="shrink-0 rounded-full border px-3 py-1.5 text-sm whitespace-nowrap aria-checked:border-transparent aria-checked:bg-[var(--tone-soft)] aria-checked:font-medium aria-checked:text-[var(--tone-ink)]"
            >
              {EVENT_KIND_META[k].icon} {EVENT_KIND_META[k].label}
            </button>
          ))}
        </div>

        {d.kind === "custom" && (
          <Field label="Custom type" htmlFor="ev-custom">
            <Input id="ev-custom" value={d.customKind} onChange={(e) => set("customKind", e.target.value)} maxLength={40} placeholder="e.g. Book club" />
          </Field>
        )}

        <Field label="Title" htmlFor="ev-title" error={error}>
          <Input
            id="ev-title"
            autoFocus
            value={d.title}
            onChange={(e) => set("title", e.target.value)}
            placeholder={d.kind === "birthday" ? "e.g. Mum's birthday" : "e.g. Coffee with Sam"}
            maxLength={200}
          />
        </Field>

        <label className="flex items-center justify-between rounded-xl border px-3 py-2.5">
          <span className="text-sm font-medium">All day</span>
          <Switch checked={d.allDay} onCheckedChange={(v) => set("allDay", v)} />
        </label>

        <div className="grid grid-cols-2 gap-3">
          <Field label={d.allDay ? "Starts" : "Date"} htmlFor="ev-date">
            <Input
              id="ev-date"
              type="date"
              value={d.startDate}
              onChange={(e) => setD((x) => ({ ...x, startDate: e.target.value, endDate: x.endDate < e.target.value ? e.target.value : x.endDate }))}
              required
            />
          </Field>
          {d.allDay ? (
            <Field label="Ends" htmlFor="ev-end-date">
              <Input id="ev-end-date" type="date" min={d.startDate} value={d.endDate} onChange={(e) => set("endDate", e.target.value)} />
            </Field>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <Field label="From" htmlFor="ev-start">
                <Input id="ev-start" type="time" value={d.startTime} onChange={(e) => set("startTime", e.target.value)} required />
              </Field>
              <Field label="To" htmlFor="ev-end">
                <Input id="ev-end" type="time" value={d.endTime} onChange={(e) => set("endTime", e.target.value)} />
              </Field>
            </div>
          )}
        </div>
        <p className="-mt-2 text-xs text-muted-foreground">Time zone: {d.timeZone.replace(/_/g, " ")}</p>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Repeat" htmlFor="ev-repeat">
            <NativeSelect
              id="ev-repeat"
              value={d.recurrence ? `${d.recurrence.freq}:${d.recurrence.interval}` : ""}
              onChange={(e) => {
                const [freq, interval] = e.target.value.split(":");
                set("recurrence", e.target.value ? { freq: freq as Recurrence["freq"], interval: Number(interval), until: d.recurrence?.until ?? null } : null);
              }}
            >
              <option value="">Doesn&apos;t repeat</option>
              <option value="daily:1">Every day</option>
              <option value="weekly:1">Every week</option>
              <option value="weekly:2">Every 2 weeks</option>
              <option value="monthly:1">Every month</option>
              <option value="yearly:1">Every year</option>
            </NativeSelect>
          </Field>
          <Field label="Ends repeating" htmlFor="ev-until">
            <Input
              id="ev-until"
              type="date"
              disabled={!d.recurrence}
              min={d.startDate}
              value={d.recurrence?.until ?? ""}
              onChange={(e) => d.recurrence && set("recurrence", { ...d.recurrence, until: e.target.value || null })}
            />
          </Field>
        </div>

        <Field label="Reminders">
          <div className="flex flex-wrap gap-1.5">
            {d.reminders.map((m) => (
              <span key={m} className="inline-flex items-center gap-1 rounded-full bg-accent px-2.5 py-1 text-xs text-accent-foreground">
                {REMINDERS.find((r) => r.v === m)?.l ?? `${m} min before`}
                <button type="button" aria-label="Remove reminder" onClick={() => set("reminders", d.reminders.filter((x) => x !== m))}>
                  <X className="size-3" />
                </button>
              </span>
            ))}
            {d.reminders.length < 5 && (
              <select
                aria-label="Add reminder"
                className="h-7 rounded-full border bg-background px-2 text-xs"
                value=""
                onChange={(e) => e.target.value && set("reminders", [...new Set([...d.reminders, Number(e.target.value)])].sort((a, b) => a - b))}
              >
                <option value="">+ Add reminder</option>
                {REMINDERS.filter((r) => !d.reminders.includes(r.v)).map((r) => (
                  <option key={r.v} value={r.v}>
                    {r.l}
                  </option>
                ))}
              </select>
            )}
          </div>
        </Field>

        <Field label="Location" htmlFor="ev-loc">
          <Input id="ev-loc" value={d.location} onChange={(e) => set("location", e.target.value)} maxLength={200} placeholder="Optional" />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Icon">
            <EmojiPicker value={d.icon} onChange={(v) => set("icon", v)} />
          </Field>
          <Field label="Linked task" htmlFor="ev-task">
            <NativeSelect id="ev-task" value={d.linkedTaskId} onChange={(e) => set("linkedTaskId", e.target.value)}>
              <option value="">None</option>
              {tasks.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title.slice(0, 40)}
                </option>
              ))}
            </NativeSelect>
          </Field>
        </div>

        <Field label="Color">
          <ColorPicker value={d.color} onChange={(v) => set("color", v)} />
        </Field>

        <Field label="Stickers">
          <StickerPicker value={d.stickers} onChange={(v) => set("stickers", v)} />
        </Field>

        <Field label="Description & notes" htmlFor="ev-notes">
          <StickerTextarea id="ev-notes" value={d.notes} onChange={(v) => set("notes", v)} maxLength={4000} placeholder="Plans, places, who's coming… add stickers ✨" />
        </Field>

        <div className="sticky bottom-0 -mx-5 flex gap-2 border-t bg-popover/95 px-5 pt-3 pb-1 backdrop-blur">
          <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" disabled={pending} className="flex-1">
            {pending ? "Saving…" : d.id ? "Save changes" : (
              <>
                <Plus /> Add event
              </>
            )}
          </Button>
        </div>
      </form>
    </ResponsiveDialog>
  );
}
