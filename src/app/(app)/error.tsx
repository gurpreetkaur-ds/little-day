"use client";

import { StickerArt } from "@/components/stickers/sticker-art";
import { Button } from "@/components/ui/button";

export default function AppError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="grid place-items-center py-20 text-center">
      <StickerArt name="cloud" size={72} />
      <h1 className="mt-3 text-lg font-semibold">Something went a little sideways</h1>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">Your data is safe. Try again, and if it keeps happening, refresh the page.</p>
      <Button className="mt-4" onClick={reset}>Try again</Button>
    </div>
  );
}
