import { ImageResponse } from "next/og";
import { AppIconArt } from "@/components/app/app-icon";

export const dynamic = "force-static";

export function generateStaticParams() {
  return [{ size: "192" }, { size: "512" }, { size: "maskable" }];
}

/** PWA icons rendered at build time from the same flower artwork as the in-app logo. */
export async function GET(_req: Request, ctx: RouteContext<"/icons/[size]">) {
  const { size } = await ctx.params;
  const px = size === "192" ? 192 : 512;
  return new ImageResponse(<AppIconArt size={px} padded={size === "maskable"} />, { width: px, height: px });
}
