import { db } from "@/db";
import { getSession } from "@/server/auth-guard";
import { getCustomStickerData } from "@/server/services/selfcare";
import { verifyStickerSignature } from "@/server/signed-url";

export const runtime = "nodejs";

/** Serves a private custom sticker: valid unexpired signature AND the owner's session required. */
export async function GET(req: Request, ctx: RouteContext<"/api/stickers/[id]">) {
  const { id } = await ctx.params;
  const url = new URL(req.url);
  if (!/^[0-9a-f-]{36}$/.test(id) || !verifyStickerSignature(id, url.searchParams.get("exp"), url.searchParams.get("sig"))) {
    return new Response("Not found", { status: 404 });
  }
  const session = await getSession();
  if (!session) return new Response("Not found", { status: 404 });
  const file = await getCustomStickerData(db, session.user.id, id);
  if (!file) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(file.data), {
    headers: {
      "Content-Type": file.mime,
      "Cache-Control": "private, max-age=3600",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "Content-Disposition": "inline",
    },
  });
}
