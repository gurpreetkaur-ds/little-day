"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { saveJournalAction } from "@/app/actions/selfcare";
import { ResponsiveDialog } from "@/components/app/dialogs";
import { Field } from "@/components/app/primitives";
import { EmojiPicker, StickerPicker } from "@/components/stickers/pickers";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StickerTextarea } from "@/components/stickers/inline-stickers";
import type { StickerPlacement } from "@/db/schema";

export type JournalKind = "journal" | "gratitude" | "win" | "note" | "memory";
export type JournalDraft = { id?: string; kind: JournalKind; title: string; body: string; icon: string | null; stickers: StickerPlacement[] };

export const JOURNAL_META: Record<JournalKind, { label: string; prompt: string; sticker: string }> = {
  journal: { label: "Journal entry", prompt: "How are you, really?", sticker: "book" },
  gratitude: { label: "Gratitude", prompt: "One thing I'm grateful for today…", sticker: "heart" },
  win: { label: "Personal win", prompt: "Something I'm proud of (big or tiny)…", sticker: "star" },
  note: { label: "Quick note", prompt: "Jot it down…", sticker: "pencil" },
  memory: { label: "Memory", prompt: "A little moment I want to keep… (add a sticker for where, who or what ✨)", sticker: "camera" },
};

export function JournalEditor({ open, onOpenChange, initial }: { open: boolean; onOpenChange: (o: boolean) => void; initial: JournalDraft }) {
  const [d, setD] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const meta = JOURNAL_META[d.kind];

  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange} title={d.id ? `Edit ${meta.label.toLowerCase()}` : meta.label} description="Private to you. Never used to train AI models.">
      <form
        className="grid gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          start(async () => {
            const r = await saveJournalAction({ kind: d.kind, title: d.title, body: d.body, icon: d.icon, stickers: d.stickers }, d.id);
            if (!r.ok) return setError(r.error);
            toast.success("Saved");
            onOpenChange(false);
          });
        }}
      >
        {(d.kind === "journal" || d.kind === "memory") && (
          <Field label="Title" htmlFor="j-title">
            <Input id="j-title" value={d.title} onChange={(e) => setD({ ...d, title: e.target.value })} maxLength={120} placeholder="Optional" />
          </Field>
        )}
        <Field label="Entry" htmlFor="j-body" error={error}>
          <StickerTextarea id="j-body" autoFocus value={d.body} onChange={(body) => setD({ ...d, body })} placeholder={meta.prompt} className="min-h-36" maxLength={10000} />
        </Field>
        <Field label="Icon">
          <EmojiPicker value={d.icon} onChange={(v) => setD({ ...d, icon: v })} />
        </Field>
        <Field label="Stickers">
          <StickerPicker value={d.stickers} onChange={(v) => setD({ ...d, stickers: v })} max={4} />
        </Field>
        <div className="flex gap-2">
          <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" className="flex-1" disabled={pending || !d.body.trim()}>
            {pending ? "Saving…" : "Save"}
          </Button>
        </div>
      </form>
    </ResponsiveDialog>
  );
}
