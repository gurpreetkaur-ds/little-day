import Link from "next/link";
import { StickerArt } from "@/components/stickers/sticker-art";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center px-6 text-center">
      <div className="grid justify-items-center gap-3">
        <StickerArt name="envelope" size={72} />
        <h1 className="text-xl font-semibold">This page wandered off</h1>
        <Link href="/" className="text-sm font-medium text-primary">Go home</Link>
      </div>
    </main>
  );
}
