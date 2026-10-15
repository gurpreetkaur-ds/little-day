import { ImageResponse } from "next/og";
import { AppIconArt } from "@/components/app/app-icon";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** iOS Home Screen icon (iOS applies its own rounded mask). */
export default function AppleIcon() {
  return new ImageResponse(<AppIconArt size={180} />, size);
}
