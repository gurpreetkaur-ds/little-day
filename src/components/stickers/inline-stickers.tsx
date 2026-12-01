"use client";

import { Search, Smile } from "lucide-react";
import { Fragment, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Textarea } from "@/components/ui/textarea";
import { inlineStickerToken, searchStickers, STICKERS_BY_KEY, type StickerCategory } from "@/lib/stickers";
import { cn } from "@/lib/utils";
import { StickerCategoryChips } from "./pickers";
import { StickerArt } from "./sticker-art";

/**
 * Renders text with inline stickers: ":pizza:" becomes the pizza sticker. Unknown tokens
 * (e.g. a time like "10:30:") are left as plain text, so ordinary writing is never mangled.
 */
export function StickerText({ text, size = 22, className }: { text: string; size?: number; className?: string }) {
  const parts = useMemo(() => {
    const out: Array<string | { key: string }> = [];
    let last = 0;
    for (const m of text.matchAll(/:([a-z]+):/g)) {
      if (!STICKERS_BY_KEY.has(m[1])) continue;
      if (m.index > last) out.push(text.slice(last, m.index));
      out.push({ key: m[1] });
      last = m.index + m[0].length;
    }
    if (last < text.length) out.push(text.slice(last));
    return out;
  }, [text]);
  return (
    <span className={className}>
      {parts.map((p, i) =>
        typeof p === "string" ? (
          <Fragment key={i}>{p}</Fragment>
        ) : (
          <StickerArt
            key={i}
            name={p.key}
            size={size}
            title={STICKERS_BY_KEY.get(p.key)?.label}
            className="mx-0.5 inline-block align-[-0.3em] transition-transform hover:-rotate-6 hover:scale-110"
          />
        ),
      )}
    </span>
  );
}

/** Popover grid of library stickers; calls onPick with the sticker key. */
export function InlineStickerButton({ onPick, className }: { onPick: (key: string) => void; className?: string }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<StickerCategory | null>(null);
  const list = searchStickers(q, cat);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger render={<Button type="button" variant="ghost" size="sm" className={cn("h-7 gap-1 px-2 text-xs", className)} />}>
        <Smile className="size-3.5" /> Add sticker
      </PopoverTrigger>
      <PopoverContent className="w-[min(22rem,calc(100vw-2rem))] p-3" align="end">
        <div className="relative mb-2">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search (coffee, beach, cat…)" className="h-8 pl-7 text-sm" aria-label="Search stickers" />
        </div>
        <StickerCategoryChips value={cat} onChange={setCat} />
        <div className="mt-2 grid max-h-56 grid-cols-6 gap-1 overflow-y-auto" role="listbox" aria-label="Stickers">
          {list.map((s) => (
            <button
              key={s.key}
              type="button"
              role="option"
              aria-selected={false}
              title={s.label}
              aria-label={`Insert ${s.label} sticker`}
              className="grid aspect-square place-items-center rounded-lg transition hover:bg-muted active:scale-90"
              onClick={() => {
                onPick(s.key);
                setOpen(false);
              }}
            >
              <StickerArt name={s.key} size={34} />
            </button>
          ))}
          {list.length === 0 && <p className="col-span-full py-4 text-center text-sm text-muted-foreground">No stickers match</p>}
        </div>
        <p className="mt-2 text-xs text-muted-foreground">Stickers appear right inside your text ✨</p>
      </PopoverContent>
    </Popover>
  );
}

/** A textarea with an "Add sticker" button that drops a sticker at the cursor, plus a live preview. */
export function StickerTextarea({
  id,
  value,
  onChange,
  className,
  ...rest
}: Omit<React.ComponentProps<typeof Textarea>, "value" | "onChange"> & { value: string; onChange: (v: string) => void }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const hasStickers = useMemo(() => [...value.matchAll(/:([a-z]+):/g)].some((m) => STICKERS_BY_KEY.has(m[1])), [value]);

  function insert(key: string) {
    const el = ref.current;
    const token = inlineStickerToken(key);
    const start = el?.selectionStart ?? value.length;
    const end = el?.selectionEnd ?? value.length;
    const before = value.slice(0, start);
    const pad = before && !/\s$/.test(before) ? " " : "";
    const next = `${before}${pad}${token} ${value.slice(end)}`;
    const max = typeof rest.maxLength === "number" ? rest.maxLength : Infinity;
    if (next.length > max) return;
    onChange(next);
    const caret = before.length + pad.length + token.length + 1;
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(caret, caret);
    });
  }

  return (
    <div className="grid gap-1.5">
      <div className="relative">
        <Textarea ref={ref} id={id} value={value} onChange={(e) => onChange(e.target.value)} className={cn("pb-9", className)} {...rest} />
        <div className="absolute right-1.5 bottom-1.5">
          <InlineStickerButton onPick={insert} className="bg-background/80 backdrop-blur" />
        </div>
      </div>
      {hasStickers && (
        <div className="rounded-xl border border-dashed bg-muted/40 px-3 py-2 text-sm whitespace-pre-wrap" aria-label="Sticker preview">
          <span className="mb-1 block text-[11px] font-medium tracking-wide text-muted-foreground uppercase">Preview</span>
          <StickerText text={value} />
        </div>
      )}
    </div>
  );
}
