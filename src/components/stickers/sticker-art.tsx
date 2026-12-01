import type { SVGProps } from "react";
import { MORE_ART, type Art } from "./sticker-art-more";

/**
 * Original hand-drawn-style sticker illustrations (inline SVG — no external assets).
 */

const INK = "#4a3f5c";

const ART: Record<string, Art> = {
  ...MORE_ART,
  star: ({ ink }) => (
    <path d="M32 7l7.6 15.4 17 2.5-12.3 12 2.9 16.9L32 45.8l-15.2 8 2.9-16.9-12.3-12 17-2.5z" fill="#FFE08A" stroke={ink} strokeWidth="2.5" strokeLinejoin="round" />
  ),
  sparkles: ({ ink }) => (
    <g stroke={ink} strokeWidth="2.2" strokeLinejoin="round">
      <path d="M26 10c2 10 6 14 16 16-10 2-14 6-16 16-2-10-6-14-16-16 10-2 14-6 16-16z" fill="#FFF0A8" />
      <path d="M47 36c1 5 3 7 8 8-5 1-7 3-8 8-1-5-3-7-8-8 5-1 7-3 8-8z" fill="#F9C9D8" />
      <path d="M48 8c.7 3.3 2 4.6 5 5.3-3 .7-4.3 2-5 5.2-.7-3.2-2-4.5-5-5.2 3-.7 4.3-2 5-5.3z" fill="#D8CCF5" />
    </g>
  ),
  flower: ({ ink }) => (
    <g stroke={ink} strokeWidth="2.2">
      {[0, 72, 144, 216, 288].map((r) => (
        <ellipse key={r} cx="32" cy="18" rx="9" ry="12" fill="#F9C9D8" transform={`rotate(${r} 32 32)`} />
      ))}
      <circle cx="32" cy="32" r="7.5" fill="#FFE08A" />
    </g>
  ),
  tulip: ({ ink }) => (
    <g stroke={ink} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
      <path d="M32 34v22" fill="none" />
      <path d="M32 48c-6-1-10-5-11-10 6 0 10 4 11 10zM32 52c5-1 9-5 10-10-5 0-9 4-10 10z" fill="#BFE0C4" />
      <path d="M20 14l6 6 6-10 6 10 6-6v10c0 7-5 12-12 12s-12-5-12-12z" fill="#F7A8BE" />
    </g>
  ),
  heart: ({ ink }) => (
    <g stroke={ink} strokeWidth="2.5" strokeLinejoin="round">
      <path d="M32 54S9 40 9 24c0-7 5-13 12-13 5 0 9 3 11 7 2-4 6-7 11-7 7 0 12 6 12 13 0 16-23 30-23 30z" fill="#F7A8BE" />
      <path d="M19 21c1-3 3-4 5-4" stroke="#fff" strokeWidth="3" strokeLinecap="round" fill="none" />
    </g>
  ),
  bow: ({ ink }) => (
    <g stroke={ink} strokeWidth="2.2" strokeLinejoin="round">
      <path d="M32 30L12 18c-4-2-7 1-6 6l2 10c1 5 5 6 9 4z" fill="#F7A8BE" />
      <path d="M32 30l20-12c4-2 7 1 6 6l-2 10c-1 5-5 6-9 4z" fill="#F7A8BE" />
      <path d="M28 34l-8 20 6-2 4 5 4-21zM36 34l8 20-6-2-4 5-4-21z" fill="#F4BCCB" />
      <rect x="27" y="25" width="10" height="11" rx="4" fill="#F9C9D8" />
    </g>
  ),
  book: ({ ink }) => (
    <g stroke={ink} strokeWidth="2.2" strokeLinejoin="round">
      <path d="M10 16c8-3 15-2 22 3v34c-7-5-14-6-22-3z" fill="#CFE3F7" />
      <path d="M54 16c-8-3-15-2-22 3v34c7-5 14-6 22-3z" fill="#D8CCF5" />
      <path d="M16 24c4-1 8-1 11 1M16 31c4-1 8-1 11 1M37 25c3-2 7-2 11-1M37 32c3-2 7-2 11-1" stroke={ink} strokeWidth="1.6" strokeLinecap="round" fill="none" />
    </g>
  ),
  pencil: ({ ink }) => (
    <g stroke={ink} strokeWidth="2.2" strokeLinejoin="round">
      <path d="M44 9l11 11-29 29-14 3 3-14z" fill="#FFE08A" />
      <path d="M44 9l11 11-5 5-11-11z" fill="#F7A8BE" />
      <path d="M15 38l11 11-14 3z" fill="#F5E6D3" />
      <path d="M12 52l2-6 4 4z" fill={ink} />
    </g>
  ),
  coffee: ({ ink }) => (
    <g stroke={ink} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
      <path d="M13 26h32v12c0 9-7 16-16 16s-16-7-16-16z" fill="#F5E6D3" />
      <path d="M45 30h3c4 0 6 3 6 6s-2 6-6 6h-4" fill="none" />
      <path d="M17 26c0-2 1-3 3-3h18c2 0 3 1 3 3" fill="#C9A88A" />
      <path d="M23 9c-2 3 2 5 0 8M31 7c-2 3 2 5 0 8M39 9c-2 3 2 5 0 8" fill="none" />
      <path d="M25 39c2 2 5 2 7 0" fill="none" />
      <circle cx="22" cy="35" r="1.4" fill={ink} stroke="none" />
      <circle cx="35" cy="35" r="1.4" fill={ink} stroke="none" />
    </g>
  ),
  tea: ({ ink }) => (
    <g stroke={ink} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
      <path d="M12 24h34v14c0 9-7 15-17 15s-17-6-17-15z" fill="#D8E9D2" />
      <path d="M46 28h3c4 0 6 3 6 6s-2 7-7 7h-3" fill="none" />
      <path d="M32 24V12" fill="none" />
      <rect x="28" y="30" width="9" height="9" rx="1.5" fill="#F9C9D8" />
      <path d="M32 12v18" fill="none" strokeWidth="1.5" />
    </g>
  ),
  plant: ({ ink }) => (
    <g stroke={ink} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
      <path d="M32 38V20" fill="none" />
      <path d="M32 28c-9 1-15-4-16-12 9-1 15 4 16 12zM32 24c8 0 13-6 13-13-8 0-13 6-13 13z" fill="#BFE0C4" />
      <path d="M18 38h28l-4 18H22z" fill="#F4C3A6" />
      <path d="M16 36h32v5H16z" fill="#E9AE8E" />
    </g>
  ),
  leaf: ({ ink }) => (
    <g stroke={ink} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
      <path d="M12 52C10 28 26 12 54 10c0 26-16 44-42 42z" fill="#BFE0C4" />
      <path d="M14 50L44 20M24 40h10M30 34v-9" fill="none" />
    </g>
  ),
  cloud: ({ ink }) => (
    <g stroke={ink} strokeWidth="2.4" strokeLinejoin="round">
      <path d="M18 46c-6 0-10-4-10-9s4-9 10-9c1-8 7-13 14-13 8 0 13 5 15 11 6 0 10 5 10 10s-4 10-10 10z" fill="#E6EEFA" />
      <circle cx="26" cy="36" r="1.6" fill={ink} stroke="none" />
      <circle cx="38" cy="36" r="1.6" fill={ink} stroke="none" />
      <path d="M29 40c2 2 4 2 6 0" fill="none" strokeLinecap="round" strokeWidth="2" />
    </g>
  ),
  sun: ({ ink }) => (
    <g stroke={ink} strokeWidth="2.2" strokeLinecap="round">
      {Array.from({ length: 8 }).map((_, i) => (
        <path key={i} d="M32 5v8" transform={`rotate(${i * 45} 32 32)`} />
      ))}
      <circle cx="32" cy="32" r="13" fill="#FFE08A" />
      <path d="M27 34c3 3 7 3 10 0" fill="none" />
    </g>
  ),
  moon: ({ ink }) => (
    <g stroke={ink} strokeWidth="2.4" strokeLinejoin="round">
      <path d="M40 9a22 22 0 1 0 15 33A18 18 0 0 1 40 9z" fill="#FFF0A8" />
      <path d="M50 14l1.5 3 3 1.5-3 1.5L50 23l-1.5-3-3-1.5 3-1.5z" fill="#D8CCF5" strokeWidth="1.6" />
    </g>
  ),
  rainbow: ({ ink }) => (
    <g stroke={ink} strokeWidth="2.2" fill="none">
      <path d="M8 46a24 24 0 0 1 48 0" stroke="#F7A8BE" strokeWidth="7" />
      <path d="M15 46a17 17 0 0 1 34 0" stroke="#FFE08A" strokeWidth="7" />
      <path d="M22 46a10 10 0 0 1 20 0" stroke="#BFE0C4" strokeWidth="7" />
      <path d="M4 46a28 28 0 0 1 56 0M26 46a6 6 0 0 1 12 0" stroke={ink} />
      <path d="M4 50c0-4 3-6 7-6s6 2 7 5c2 0 4 1 4 4s-2 3-4 3H8c-3 0-4-3-4-6zM42 50c0-4 3-6 7-6s6 2 7 5c2 0 4 1 4 4s-2 3-4 3H46c-3 0-4-3-4-6z" fill="#fff" stroke={ink} />
    </g>
  ),
  cake: ({ ink }) => (
    <g stroke={ink} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
      <rect x="12" y="30" width="40" height="22" rx="4" fill="#F9C9D8" />
      <path d="M12 38c4 3 7 3 10 0s7-3 10 0 7 3 10 0 6-3 10 0" fill="none" />
      <rect x="29" y="16" width="6" height="14" rx="2" fill="#D8CCF5" />
      <path d="M32 6c3 3 3 6 0 8-3-2-3-5 0-8z" fill="#FFE08A" />
    </g>
  ),
  gift: ({ ink }) => (
    <g stroke={ink} strokeWidth="2.2" strokeLinejoin="round">
      <rect x="11" y="26" width="42" height="28" rx="3" fill="#CFE3F7" />
      <rect x="8" y="19" width="48" height="10" rx="3" fill="#D8CCF5" />
      <path d="M32 19v35" stroke="#F7A8BE" strokeWidth="5" />
      <path d="M32 19c-3-8-13-11-14-5s10 5 14 5zM32 19c3-8 13-11 14-5s-10 5-14 5z" fill="#F7A8BE" />
    </g>
  ),
  cherry: ({ ink }) => (
    <g stroke={ink} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
      <path d="M22 38c4-12 10-22 20-28M42 38c-1-10 0-20 0-28" fill="none" />
      <path d="M42 10c6-2 11 0 13 4-6 2-10 0-13-4z" fill="#BFE0C4" />
      <circle cx="21" cy="44" r="10" fill="#F48FA8" />
      <circle cx="43" cy="44" r="10" fill="#F48FA8" />
      <path d="M16 41c1-2 2-3 4-3M38 41c1-2 2-3 4-3" stroke="#fff" strokeWidth="2.4" fill="none" />
    </g>
  ),
  strawberry: ({ ink }) => (
    <g stroke={ink} strokeWidth="2.2" strokeLinejoin="round">
      <path d="M32 58C18 50 12 38 14 28c1-6 8-8 18-8s17 2 18 8c2 10-4 22-18 30z" fill="#F48FA8" />
      <path d="M20 20l6 3 6-8 6 8 6-3-4 8H24z" fill="#BFE0C4" />
      {[[24, 34], [32, 31], [40, 34], [28, 42], [36, 42], [32, 50]].map(([x, y]) => (
        <ellipse key={`${x}-${y}`} cx={x} cy={y} rx="1.2" ry="1.8" fill="#FFF0A8" stroke="none" />
      ))}
    </g>
  ),
  balloon: ({ ink }) => (
    <g stroke={ink} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
      <path d="M32 6c10 0 17 8 17 18 0 11-9 20-17 20S15 35 15 24C15 14 22 6 32 6z" fill="#D8CCF5" />
      <path d="M29 44h6l-3 4z" fill="#D8CCF5" />
      <path d="M32 48c-4 4 4 6 0 10" fill="none" />
      <path d="M23 18c1-3 4-5 7-5" stroke="#fff" strokeWidth="3" fill="none" />
    </g>
  ),
  envelope: ({ ink }) => (
    <g stroke={ink} strokeWidth="2.2" strokeLinejoin="round">
      <rect x="8" y="16" width="48" height="34" rx="4" fill="#F5E6D3" />
      <path d="M8 20l24 17 24-17" fill="none" />
      <path d="M32 33c-3-3-7-2-7 1 0 4 7 7 7 7s7-3 7-7c0-3-4-4-7-1z" fill="#F48FA8" />
    </g>
  ),
  music: ({ ink }) => (
    <g stroke={ink} strokeWidth="2.2" strokeLinejoin="round">
      <path d="M26 46V14l26-6v32" fill="none" />
      <path d="M26 14l26-6v8l-26 6z" fill="#D8CCF5" />
      <ellipse cx="19" cy="46" rx="8" ry="6.5" fill="#CFE3F7" />
      <ellipse cx="45" cy="40" rx="8" ry="6.5" fill="#F9C9D8" />
    </g>
  ),
  coin: ({ ink }) => (
    <g stroke={ink} strokeWidth="2.2">
      <circle cx="32" cy="32" r="22" fill="#FFE08A" />
      <circle cx="32" cy="32" r="16" fill="#FFF0A8" />
      <path d="M36 25c-1-2-3-3-5-3-3 0-5 2-5 4 0 5 11 3 11 9 0 2-2 4-6 4-2 0-4-1-5-3M31 19v3M31 39v3" fill="none" strokeLinecap="round" />
    </g>
  ),
};

export function StickerArt({
  name,
  size = 40,
  title,
  ...rest
}: { name: string; size?: number; title?: string } & Omit<SVGProps<SVGSVGElement>, "name">) {
  const Draw = ART[name];
  if (!Draw) return null;
  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      {...rest}
      // stacked white shadows give the "die-cut" sticker border
      style={{
        filter:
          "drop-shadow(0 0 1px #fff) drop-shadow(0 0 1px #fff) drop-shadow(0 0 1px #fff) drop-shadow(0 1px 1.5px rgb(0 0 0 / 0.12))",
        ...rest.style,
      }}
    >
      <Draw ink={INK} />
    </svg>
  );
}
