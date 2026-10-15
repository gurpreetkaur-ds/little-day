import Link from "next/link";
import { StickerArt } from "@/components/stickers/sticker-art";
import { APP_NAME, APP_TAGLINE } from "@/lib/config";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <main className="pt-safe pb-safe relative grid min-h-dvh place-items-center overflow-hidden px-4 py-10">
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <StickerArt name="cloud" size={110} className="absolute top-[8%] left-[6%] opacity-70" />
        <StickerArt name="flower" size={70} className="absolute right-[10%] bottom-[12%] rotate-12" />
        <StickerArt name="star" size={48} className="absolute top-[16%] right-[16%] -rotate-12" />
        <StickerArt name="leaf" size={56} className="absolute bottom-[18%] left-[12%] -rotate-6" />
      </div>
      <div className="relative w-full max-w-sm">
        <Link href="/" className="mb-6 flex flex-col items-center gap-2 text-center">
          <StickerArt name="flower" size={56} />
          <span className="text-2xl font-semibold tracking-tight">{APP_NAME}</span>
          <span className="text-sm text-muted-foreground">{APP_TAGLINE}</span>
        </Link>
        <div className="rounded-3xl border bg-card p-6 shadow-soft">{children}</div>
        <p className="mt-4 text-center text-xs text-muted-foreground">
          <Link href="/privacy" className="underline-offset-4 hover:underline">
            Privacy
          </Link>
        </p>
      </div>
    </main>
  );
}
