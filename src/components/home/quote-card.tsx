"use client";

import { Bookmark, RefreshCw } from "lucide-react";
import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { setFavoriteQuoteAction } from "@/app/actions/selfcare";
import { StickerArt } from "@/components/stickers/sticker-art";
import { Button } from "@/components/ui/button";
import { pickQuote, QUOTES_BY_ID, type Quote } from "@/lib/quotes";
import { cn } from "@/lib/utils";

const SESSION_KEY = "ld-quote-session";
const LAST_KEY = "ld-quote-last";

function safeGet(store: Storage | undefined, key: string) {
  try {
    return store?.getItem(key) ?? null;
  } catch {
    return null;
  }
}
function safeSet(store: Storage | undefined, key: string, v: string) {
  try {
    store?.setItem(key, v);
  } catch {}
}

/**
 * A new quote every app session: sessionStorage survives in-app navigation but not a fresh
 * open, and the last shown id (localStorage) is excluded so it never immediately repeats.
 */
export function QuoteCard({ favorites }: { favorites: string[] }) {
  const [quote, setQuote] = useState<Quote | null>(null);
  const [favs, setFavs] = useState(favorites);
  const [, start] = useTransition();

  useEffect(() => {
    const existing = safeGet(window.sessionStorage, SESSION_KEY);
    let q = existing ? QUOTES_BY_ID.get(existing) : undefined;
    if (!q) {
      q = pickQuote(safeGet(window.localStorage, LAST_KEY));
      safeSet(window.sessionStorage, SESSION_KEY, q.id);
      safeSet(window.localStorage, LAST_KEY, q.id);
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reading browser-only storage after mount
    setQuote(q);
  }, []);

  function another() {
    const q = pickQuote(quote?.id);
    safeSet(window.sessionStorage, SESSION_KEY, q.id);
    safeSet(window.localStorage, LAST_KEY, q.id);
    setQuote(q);
  }

  function toggleFav() {
    if (!quote) return;
    const fav = !favs.includes(quote.id);
    setFavs((f) => (fav ? [...f, quote.id] : f.filter((x) => x !== quote.id)));
    start(async () => {
      const r = await setFavoriteQuoteAction(quote.id, fav);
      if (!r.ok) toast.error(r.error);
      else if (fav) toast.success("Saved to your favorite quotes");
    });
  }

  if (!quote) return <div className="h-[132px] animate-pulse rounded-3xl bg-accent/60" aria-hidden />;

  const isFav = favs.includes(quote.id);
  return (
    <figure className="animate-rise relative overflow-hidden rounded-3xl bg-accent px-5 py-5 pr-16 text-accent-foreground sm:px-7 sm:py-6">
      <StickerArt name={quote.sticker} size={52} className="absolute top-3 right-3 rotate-6" />
      <blockquote className="text-[17px] leading-snug font-medium text-balance sm:text-lg">“{quote.text}”</blockquote>
      <figcaption className="mt-2 text-sm opacity-80">
        {quote.author ? (
          <>
            — {quote.author}
            {quote.source && <span className="italic">, {quote.source}</span>}
          </>
        ) : (
          "— a little note for you"
        )}
      </figcaption>
      <div className="mt-3 -mb-1 flex gap-1">
        <Button variant="ghost" size="sm" className="text-accent-foreground hover:bg-background/40" onClick={toggleFav} aria-pressed={isFav}>
          <Bookmark className={cn(isFav && "fill-current")} /> {isFav ? "Saved" : "Save"}
        </Button>
        <Button variant="ghost" size="sm" className="text-accent-foreground hover:bg-background/40" onClick={another}>
          <RefreshCw /> Another
        </Button>
      </div>
    </figure>
  );
}
