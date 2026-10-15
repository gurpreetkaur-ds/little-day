"use server";

import { cookies, headers } from "next/headers";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { deleteAccount, deleteAllUserContent } from "@/server/services/account";
import {
  notificationSchema,
  preferencesSchema,
  setAiConsent,
  updateNotificationPrefs,
  updatePreferences,
} from "@/server/services/preferences";
import { db } from "@/db";
import { user } from "@/db/schema";
import { eq } from "drizzle-orm";
import { run } from "./run";

export async function updatePreferencesAction(input: z.input<typeof preferencesSchema>) {
  return run(async (userId, database) => {
    const parsed = preferencesSchema.parse(input);
    await updatePreferences(database, userId, parsed);
    if (parsed.palette) {
      (await cookies()).set("ld-palette", parsed.palette, {
        path: "/",
        maxAge: 60 * 60 * 24 * 365,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        httpOnly: true,
      });
    }
  });
}

/** Called once by the client when the browser's zone differs from the stored default ("UTC"). */
export async function syncTimeZoneAction(timeZone: string) {
  return run(async (userId, database) => {
    await updatePreferences(database, userId, { timeZone });
  });
}

export async function updateNotificationPrefsAction(input: z.input<typeof notificationSchema>) {
  return run((userId, database) => updateNotificationPrefs(database, userId, input));
}

export async function setAiConsentAction(enabled: boolean) {
  return run((userId, database) => setAiConsent(database, userId, z.boolean().parse(enabled)));
}

export async function updateProfileAction(name: string) {
  return run(async (userId) => {
    const clean = z.string().trim().min(1, "Add your name").max(60).parse(name);
    await db.update(user).set({ name: clean, updatedAt: new Date() }).where(eq(user.id, userId));
  });
}

export async function deleteAllContentAction(confirmation: string) {
  return run(async (userId, database) => {
    if (confirmation !== "DELETE") throw new z.ZodError([{ code: "custom", path: [], message: "Type DELETE to confirm", input: confirmation }]);
    await deleteAllUserContent(database, userId);
  });
}

/** Deletes the account after re-checking the password. All owned data cascades. */
export async function deleteAccountAction(password: string) {
  return run(
    async (userId, database) => {
      const h = await headers();
      const session = await auth.api.getSession({ headers: h });
      if (!session) throw new Error("No session");
      const ctx = await auth.$context;
      const accounts = await ctx.internalAdapter.findAccounts(userId);
      const credential = accounts.find((a) => a.providerId === "credential");
      if (!credential?.password || !(await ctx.password.verify({ hash: credential.password, password }))) {
        throw new z.ZodError([{ code: "custom", path: [], message: "That password isn't right", input: "" }]);
      }
      await deleteAccount(database, userId);
      (await cookies()).delete("ld-palette");
    },
    { revalidate: false },
  );
}
