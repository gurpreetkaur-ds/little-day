"use client";

import { Heart, ImagePlus, Search, Trash2, X } from "lucide-react";
import { useMemo, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { setFavoriteStickerAction } from "@/app/actions/selfcare";
import { deleteStickerAction, uploadStickerAction } from "@/app/actions/stickers";
import { useAppData } from "@/components/app/app-data";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { StickerPlacement } from "@/db/schema";
import { searchEmoji } from "@/lib/emoji";
import { COLOR_KEYS, COLORS, searchStickers, STICKER_CATEGORIES, STICKER_POSITIONS, type StickerCategory } from "@/lib/stickers";
import { cn } from "@/lib/utils";
import { StickerImage } from "./sticker-layer";

/* ---------------- Emoji / icon picker ---------------- */

export function EmojiPicker({ value, onChange, label = "Icon" }: { value: string | null; onChange: (v: string | null) => void; label?: string }) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const list = useMemo(() => searchEmoji(q), [q]);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button type="button" variant="outline" className="h-10 w-full justify-start gap-2 px-3 font-normal" aria-label={`${label}: ${value ?? "none"}`} />
        }
      >
        <span className="text-lg leading-none">{value ?? "🙂"}</span>
        <span className="text-muted-foreground">{value ? "Change icon" : "Choose icon"}</span>
      </PopoverTrigger>
      <PopoverContent className="w-[min(20rem,calc(100vw-2rem))] p-3">
        <div className="relative mb-2">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search icons (e.g. book, coffee)" className="pl-8" aria-label="Search icons" />
        </div>
        <div className="grid max-h-56 grid-cols-8 gap-1 overflow-y-auto" role="listbox" aria-label="Icons">
          {list.map((e) => (
            <button
              key={e}
              type="button"
              role="option"
              aria-selected={value === e}
              className={cn("grid size-9 place-items-center rounded-lg text-xl hover:bg-muted", value === e && "bg-accent ring-1 ring-ring")}
              onClick={() => {
                onChange(e);
                setOpen(false);
              }}
            >
              {e}
            </button>
          ))}
          {list.length === 0 && <p className="col-span-8 py-4 text-center text-sm text-muted-foreground">No icons match</p>}
        </div>
        {value && (
          <Button type="button" variant="ghost" size="sm" className="mt-2 w-full" onClick={() => { onChange(null); setOpen(false); }}>
            Remove icon
          </Button>
        )}
      </PopoverContent>
    </Popover>
  );
}

/* ---------------- Color picker ---------------- */

export function ColorPicker({ value, onChange }: { value: string | null; onChange: (v: string | null) => void }) {
  return (
    <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Color">
      {COLOR_KEYS.map((k) => (
        <button
          key={k}
          type="button"
          role="radio"
          aria-checked={value === k}
          aria-label={COLORS[k].label}
          onClick={() => onChange(value === k ? null : k)}
          className={cn(
            "size-8 rounded-full border-2 border-transparent transition-transform active:scale-90",
            value === k && "border-foreground/60 ring-2 ring-background ring-offset-0",
          )}
          style={{ background: COLORS[k].swatch }}
        />
      ))}
    </div>
  );
}

/* ---------------- Sticker picker ---------------- */

/** Horizontally scrolling category filter shared by the sticker pickers. */
export function StickerCategoryChips({ value, onChange }: { value: StickerCategory | null; onChange: (v: StickerCategory | null) => void }) {
  const chips: Array<[StickerCategory | null, string, string]> = [
    [null, "All", "✨"],
    ...(Object.entries(STICKER_CATEGORIES) as Array<[StickerCategory, { label: string; emoji: string }]>).map(
      ([k, v]) => [k, v.label, v.emoji] as [StickerCategory, string, string],
    ),
  ];
  return (
    <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none]" role="group" aria-label="Sticker categories">
      {chips.map(([k, label, emoji]) => (
        <button
          key={k ?? "all"}
          type="button"
          aria-pressed={value === k}
          onClick={() => onChange(k)}
          className={cn(
            "inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium whitespace-nowrap transition active:scale-95",
            value === k ? "border-primary/40 bg-primary/15 text-foreground" : "bg-background text-muted-foreground hover:bg-muted",
          )}
        >
          <span aria-hidden>{emoji}</span> {label}
        </button>
      ))}
    </div>
  );
}

const POSITION_LABEL: Record<StickerPlacement["position"], string> = {
  "top-right": "↗ Top right",
  "top-left": "↖ Top left",
  "bottom-right": "↘ Bottom right",
  "bottom-left": "↙ Bottom left",
};

export function StickerPicker({
  value,
  onChange,
  max = 3,
}: {
  value: StickerPlacement[];
  onChange: (v: StickerPlacement[]) => void;
  max?: number;
}) {
  const data = useAppData();
  const [q, setQ] = useState("");
  const [tab, setTab] = useState<"all" | "fav" | "mine">("all");
  const [cat, setCat] = useState<StickerCategory | null>(null);
  const [favs, setFavs] = useState<string[]>(data.favoriteStickers);
  const [mine, setMine] = useState(data.customStickers);
  const [pending, start] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);

  const library = searchStickers(q, tab === "all" ? cat : null).map((s) => ({ ref: `lib:${s.key}`, label: s.label }));
  const customs = mine.map((c) => ({ ref: `custom:${c.id}`, label: c.name }));
  const shown = tab === "fav" ? [...library, ...customs].filter((s) => favs.includes(s.ref)) : tab === "mine" ? customs : library;

  const nextPosition = (): StickerPlacement["position"] =>
    STICKER_POSITIONS.find((p) => !value.some((v) => v.position === p)) ?? "top-right";

  function add(ref: string) {
    if (value.length >= max) {
      toast.message(`Up to ${max} stickers per card keeps things tidy ✨`);
      return;
    }
    onChange([...value, { ref, size: "md", position: nextPosition() }]);
  }

  function toggleFav(ref: string) {
    const fav = !favs.includes(ref);
    setFavs((f) => (fav ? [...f, ref] : f.filter((x) => x !== ref)));
    start(async () => {
      const r = await setFavoriteStickerAction(ref, fav);
      if (!r.ok) toast.error(r.error);
    });
  }

  function upload(file: File) {
    const fd = new FormData();
    fd.set("file", file);
    start(async () => {
      const r = await uploadStickerAction(fd);
      if (!r.ok) return void toast.error(r.error);
      setMine((m) => [{ id: r.data.id, name: r.data.name, url: r.data.url }, ...m]);
      data.customStickers.unshift({ id: r.data.id, name: r.data.name, url: r.data.url });
      setTab("mine");
      toast.success("Sticker added to your collection");
    });
  }

  return (
    <div className="grid gap-3">
      {value.length > 0 && (
        <ul className="grid gap-2" aria-label="Stickers on this card">
          {value.map((s, i) => (
            <li key={`${s.ref}-${i}`} className="flex flex-wrap items-center gap-2 rounded-xl border bg-muted/40 p-2">
              <StickerImage refId={s.ref} size={32} />
              <select
                aria-label="Sticker size"
                value={s.size}
                onChange={(e) => onChange(value.map((v, j) => (j === i ? { ...v, size: e.target.value as StickerPlacement["size"] } : v)))}
                className="h-8 rounded-lg border bg-background px-2 text-sm"
              >
                <option value="sm">Small</option>
                <option value="md">Medium</option>
                <option value="lg">Large</option>
              </select>
              <select
                aria-label="Sticker position"
                value={s.position}
                onChange={(e) =>
                  onChange(value.map((v, j) => (j === i ? { ...v, position: e.target.value as StickerPlacement["position"] } : v)))
                }
                className="h-8 rounded-lg border bg-background px-2 text-sm"
              >
                {STICKER_POSITIONS.map((p) => (
                  <option key={p} value={p}>
                    {POSITION_LABEL[p]}
                  </option>
                ))}
              </select>
              <Button type="button" variant="ghost" size="icon-sm" className="ml-auto" aria-label="Remove sticker" onClick={() => onChange(value.filter((_, j) => j !== i))}>
                <X />
              </Button>
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex rounded-lg bg-muted p-0.5 text-xs" role="tablist" aria-label="Sticker collections">
          {(["all", "fav", "mine"] as const).map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
              className={cn("rounded-md px-2.5 py-1.5 font-medium", tab === t ? "bg-background shadow-sm" : "text-muted-foreground")}
            >
              {t === "all" ? "Library" : t === "fav" ? "Favorites" : "My uploads"}
            </button>
          ))}
        </div>
        <div className="relative min-w-32 flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search stickers" className="h-8 pl-7 text-sm" aria-label="Search stickers" />
        </div>
      </div>

      {tab === "all" && <StickerCategoryChips value={cat} onChange={setCat} />}

      <div className="grid max-h-60 grid-cols-5 gap-1.5 overflow-y-auto rounded-xl border bg-background/60 p-2 sm:grid-cols-6">
        {shown.map((s) => (
          <div key={s.ref} className="group relative">
            <button
              type="button"
              onClick={() => add(s.ref)}
              className="grid aspect-square w-full place-items-center rounded-lg transition hover:bg-muted active:scale-95"
              aria-label={`Add ${s.label} sticker`}
              title={s.label}
            >
              <StickerImage refId={s.ref} size={36} />
            </button>
            <button
              type="button"
              onClick={() => toggleFav(s.ref)}
              className="absolute top-0 right-0 grid size-5 place-items-center rounded-full bg-background/90 opacity-70 shadow-sm transition group-hover:opacity-100"
              aria-label={favs.includes(s.ref) ? `Unfavorite ${s.label}` : `Favorite ${s.label}`}
              aria-pressed={favs.includes(s.ref)}
            >
              <Heart className={cn("size-3", favs.includes(s.ref) && "fill-primary text-primary")} />
            </button>
            {tab === "mine" && s.ref.startsWith("custom:") && (
              <button
                type="button"
                className="absolute bottom-0 left-0 grid size-5 place-items-center rounded-full bg-background/90 opacity-70 shadow-sm group-hover:opacity-100"
                aria-label={`Delete ${s.label}`}
                onClick={() =>
                  start(async () => {
                    const id = s.ref.slice(7);
                    const r = await deleteStickerAction(id);
                    if (!r.ok) return void toast.error(r.error);
                    setMine((m) => m.filter((x) => x.id !== id));
                    onChange(value.filter((v) => v.ref !== s.ref));
                  })
                }
              >
                <Trash2 className="size-3" />
              </button>
            )}
          </div>
        ))}
        {shown.length === 0 && (
          <p className="col-span-full py-6 text-center text-sm text-muted-foreground">
            {tab === "fav" ? "Tap the heart on a sticker to keep it here." : tab === "mine" ? "Upload your own image stickers." : "No stickers match."}
          </p>
        )}
      </div>

      <div>
        <input
          ref={fileRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          className="sr-only"
          aria-label="Upload a custom sticker"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) upload(f);
            e.target.value = "";
          }}
        />
        <Button type="button" variant="outline" size="sm" disabled={pending} onClick={() => fileRef.current?.click()}>
          <ImagePlus /> Upload sticker
        </Button>
        <span className="ml-2 text-xs text-muted-foreground">PNG, JPEG, WebP or GIF · up to 512 KB · private to you</span>
      </div>
    </div>
  );
}
