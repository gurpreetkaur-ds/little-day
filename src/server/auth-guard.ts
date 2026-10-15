import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { auth } from "@/lib/auth";

/** Session lookup, de-duplicated per request. */
export const getSession = cache(async () => auth.api.getSession({ headers: await headers() }));

/** For pages/layouts: redirects to sign-in when signed out. */
export async function requireUser() {
  const session = await getSession();
  if (!session) redirect("/sign-in");
  return session.user;
}

export class UnauthorizedError extends Error {
  constructor() {
    super("Please sign in again.");
  }
}

/** For server actions & route handlers: throws instead of redirecting. */
export async function requireUserId(): Promise<string> {
  const session = await getSession();
  if (!session) throw new UnauthorizedError();
  return session.user.id;
}
