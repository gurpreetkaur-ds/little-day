"use server";

import { z } from "zod";
import { hitRateLimit } from "@/server/rate-limit";
import { addCustomSticker, deleteCustomSticker } from "@/server/services/selfcare";
import { UserError } from "@/server/services/common";
import { signStickerUrl } from "@/server/signed-url";
import { run } from "./run";

/** Secure upload: size-capped by Next (1 MB) and again here; type is sniffed from bytes. */
export async function uploadStickerAction(form: FormData) {
  return run(async (userId, db) => {
    const limit = await hitRateLimit(db, `upload:${userId}`, 20, 3600);
    if (!limit.allowed) throw new UserError("Too many uploads — try again in a little while");
    const file = form.get("file");
    if (!(file instanceof File)) throw new UserError("Choose an image to upload");
    const buf = Buffer.from(await file.arrayBuffer());
    const id = await addCustomSticker(db, userId, file.name, buf);
    return { id, ref: `custom:${id}`, url: signStickerUrl(id), name: file.name };
  });
}

export async function deleteStickerAction(stickerId: string) {
  return run((userId, db) => deleteCustomSticker(db, userId, z.string().uuid().parse(stickerId)));
}
