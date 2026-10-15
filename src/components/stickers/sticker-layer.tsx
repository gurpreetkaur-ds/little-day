"use client";

import { useAppData } from "@/components/app/app-data";
import type { StickerPlacement } from "@/db/schema";
import { STICKER_SIZES } from "@/lib/stickers";
import { cn } from "@/lib/utils";
import { StickerArt } from "./sticker-art";

const POS: Record<StickerPlacement["position"], string> = {
  "top-right": "-top-2.5 -right-1.5 rotate-[8deg]",
  "top-left": "-top-2.5 -left-1.5 -rotate-[10deg]",
  "bottom-right": "-bottom-2 -right-1.5 -rotate-[6deg]",
  "bottom-left": "-bottom-2 -left-1.5 rotate-[7deg]",
};

export function StickerImage({ refId, size, className, title }: { refId: string; size: number; className?: string; title?: string }) {
  const { customStickers } = useAppData();
  if (refId.startsWith("lib:")) return <StickerArt name={refId.slice(4)} size={size} className={className} title={title} />;
  const custom = customStickers.find((c) => `custom:${c.id}` === refId);
  if (!custom) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- private signed URL, not optimisable
    <img
      src={custom.url}
      alt={title ?? custom.name}
      width={size}
      height={size}
      className={cn("rounded-md object-contain", className)}
      style={{ width: size, height: size, filter: "drop-shadow(0 0 1px #fff) drop-shadow(0 0 1px #fff) drop-shadow(0 1px 1.5px rgb(0 0 0 / .15))" }}
      loading="lazy"
    />
  );
}

/** Decorative stickers pinned to the corners of a card. Purely visual (aria-hidden). */
export function StickerLayer({ stickers }: { stickers: StickerPlacement[] | null | undefined }) {
  if (!stickers?.length) return null;
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      {stickers.map((s, i) => (
        <div key={`${s.ref}-${i}`} className={cn("absolute", POS[s.position])}>
          <StickerImage refId={s.ref} size={STICKER_SIZES[s.size]} />
        </div>
      ))}
    </div>
  );
}
