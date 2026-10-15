import { StickerArt } from "@/components/stickers/sticker-art";

export const metadata = { title: "Offline" };
export const dynamic = "force-static";

export default function OfflinePage() {
  return (
    <main className="grid min-h-dvh place-items-center px-6 text-center">
      <div className="grid max-w-sm justify-items-center gap-3">
        <StickerArt name="cloud" size={80} />
        <h1 className="text-xl font-semibold">You&apos;re offline</h1>
        <p className="text-sm text-muted-foreground">
          Your data lives safely on the server and isn&apos;t stored on this device, so it&apos;ll be back as soon as you reconnect. A good moment for a
          glass of water 💧
        </p>
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- full reload is required to leave the SW offline fallback */}
        <a href="/" className="mt-2 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">
          Try again
        </a>
      </div>
    </main>
  );
}
