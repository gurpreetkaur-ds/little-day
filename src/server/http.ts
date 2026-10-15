import "server-only";
import { NextResponse } from "next/server";

/**
 * CSRF defence for JSON route handlers: browsers always send Origin on cross-site POSTs,
 * so we require it to match the host. (Server Actions get the same check from Next.js,
 * and Better Auth checks origins on its own routes.)
 */
export function isSameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export const jsonError = (status: number, error: string) =>
  NextResponse.json({ error }, { status, headers: { "Cache-Control": "no-store" } });
