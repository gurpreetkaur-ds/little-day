/**
 * Expanded sticker set: travel, food, shopping, pets, celebrations, weather, hobbies and home.
 * Same hand-drawn language as the originals: 64×64 viewBox, soft pastel fills, one ink outline.
 */

export type Art = (p: { ink: string }) => React.ReactNode;

const PINK = "#F7A8BE";
const BLUSH = "#F9C9D8";
const ROSE = "#F48FA8";
const BUTTER = "#FFE08A";
const CREAM = "#FFF0A8";
const MINT = "#BFE0C4";
const SKY = "#CFE3F7";
const MIST = "#E6EEFA";
const LILAC = "#D8CCF5";
const LATTE = "#F5E6D3";
const PEACH = "#F4C3A6";
const TOAST = "#C9A88A";

const line = { strokeLinejoin: "round", strokeLinecap: "round" } as const;

/** Two dot eyes and a small smile — the face shared by the "cute" food & weather stickers. */
const Face = ({ ink, x, y, gap = 8 }: { ink: string; x: number; y: number; gap?: number }) => (
  <g>
    <circle cx={x - gap / 2} cy={y} r="1.5" fill={ink} stroke="none" />
    <circle cx={x + gap / 2} cy={y} r="1.5" fill={ink} stroke="none" />
    <path d={`M${x - 2.5} ${y + 3}c1.5 1.6 3.5 1.6 5 0`} fill="none" strokeWidth="1.8" />
  </g>
);

const CLOUD = "M18 38c-6 0-10-4-10-9s4-9 10-9c1-8 7-13 14-13 8 0 13 5 15 11 6 0 10 5 10 10s-4 10-10 10z";

export const MORE_ART: Record<string, Art> = {
  /* ---------------- Travel & places ---------------- */
  pin: ({ ink }) => (
    <g stroke={ink} strokeWidth="2.4" {...line}>
      <ellipse cx="32" cy="57" rx="11" ry="3.5" fill={MIST} />
      <path d="M32 56S13 37 13 24a19 19 0 0 1 38 0c0 13-19 32-19 32z" fill={PINK} />
      <circle cx="32" cy="24" r="7.5" fill="#fff" />
      <path d="M21 17c1.5-3 4-5 7-6" stroke="#fff" strokeWidth="3" fill="none" />
    </g>
  ),
  plane: ({ ink }) => (
    <g stroke={ink} strokeWidth="2.2" {...line}>
      <path d="M4 54c5 0 7-3 11-3s6 3 11 3" fill="none" strokeDasharray="2 4" />
      <path d="M27 31l-9-14 6-1 15 10z" fill={SKY} />
      <path d="M31 40l1 14 6-1 5-17z" fill={SKY} />
      <path d="M11 36l-4-10 5-1 7 8z" fill={PINK} />
      <path d="M8 38c12-1 30-9 44-18 4-3 8 1 5 4-9 8-27 17-42 20-5 1-9-5-7-6z" fill="#fff" />
      <circle cx="38" cy="28" r="1.6" fill={ink} stroke="none" />
      <circle cx="31" cy="31" r="1.6" fill={ink} stroke="none" />
      <circle cx="24" cy="34" r="1.6" fill={ink} stroke="none" />
    </g>
  ),
  suitcase: ({ ink }) => (
    <g stroke={ink} strokeWidth="2.2" {...line}>
      <path d="M24 20v-5a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v5" fill="none" />
      <rect x="10" y="20" width="44" height="32" rx="6" fill={PEACH} />
      <path d="M21 20v32M43 20v32" fill="none" />
      <circle cx="18" cy="55" r="2.5" fill="#fff" />
      <circle cx="46" cy="55" r="2.5" fill="#fff" />
      <path d="M32 40c-2-2-5-1.5-5 .8 0 3 5 5 5 5s5-2 5-5c0-2.3-3-2.8-5-.8z" fill={BLUSH} strokeWidth="1.6" />
      <rect x="27" y="25" width="10" height="6" rx="1.5" fill={CREAM} strokeWidth="1.6" />
    </g>
  ),
  map: ({ ink }) => (
    <g stroke={ink} strokeWidth="2.2" {...line}>
      <path d="M8 16l15-5 18 6 15-5v37l-15 5-18-6-15 5z" fill={MINT} />
      <path d="M23 11v37M41 17v37" fill="none" strokeWidth="1.6" />
      <path d="M13 42c5-4 9 1 13-3s7-10 13-8 6-3 8-5" fill="none" stroke={ROSE} strokeWidth="2.4" strokeDasharray="3 3" />
      <path d="M45 18l5 5M50 18l-5 5" fill="none" stroke={ROSE} strokeWidth="2.8" />
    </g>
  ),
  camera: ({ ink }) => (
    <g stroke={ink} strokeWidth="2.2" {...line}>
      <path d="M22 21l3-7h14l3 7" fill={LILAC} />
      <rect x="8" y="20" width="48" height="32" rx="7" fill={SKY} />
      <circle cx="32" cy="36" r="10.5" fill="#fff" />
      <circle cx="32" cy="36" r="5.5" fill={LILAC} />
      <rect x="44" y="25" width="7" height="4" rx="1.5" fill={BUTTER} strokeWidth="1.6" />
      <path d="M29 33c1-1.5 2.5-2 4-2" stroke="#fff" strokeWidth="2" fill="none" />
    </g>
  ),
  car: ({ ink }) => (
    <g stroke={ink} strokeWidth="2.2" {...line}>
      <path d="M7 43v-6c0-3 2-5 5-5h5l6-9c1-2 3-3 5-3h11c2 0 4 1 5 3l5 9h3c3 0 5 2 5 5v6c0 2-1 3-3 3H10c-2 0-3-1-3-3z" fill={PINK} />
      <path d="M22 32l5-7c.6-1 1.5-1.4 2.6-1.4H31V32zM35 32v-8.4h3.4c1 0 2 .5 2.6 1.4l5 7z" fill={MIST} strokeWidth="1.8" />
      <circle cx="19" cy="46" r="6" fill={LATTE} />
      <circle cx="45" cy="46" r="6" fill={LATTE} />
      <circle cx="19" cy="46" r="1.8" fill={ink} stroke="none" />
      <circle cx="45" cy="46" r="1.8" fill={ink} stroke="none" />
      <circle cx="54" cy="37" r="1.8" fill={BUTTER} strokeWidth="1.4" />
    </g>
  ),
  palm: ({ ink }) => (
    <g stroke={ink} strokeWidth="2.2" {...line}>
      <path d="M5 57c9-7 45-7 54 0z" fill={BUTTER} />
      <path d="M29 56c0-13 2-23 7-31l4 1.5c-4 8-5 17-5 29.5z" fill={TOAST} />
      <path d="M38 24c-8-8-21-7-26 1 9-3 17-3 26-1z" fill={MINT} />
      <path d="M38 24c1-10 11-15 18-12-8 1-14 5-18 12z" fill={MINT} />
      <path d="M38 24c9-4 19-1 21 7-7-5-14-6-21-7z" fill={MINT} />
      <path d="M38 24c-5 4-8 11-7 18 3-6 5-11 7-18z" fill={MINT} />
      <circle cx="35" cy="27" r="2.6" fill={TOAST} strokeWidth="1.6" />
      <circle cx="40" cy="28" r="2.6" fill={TOAST} strokeWidth="1.6" />
    </g>
  ),
  mountain: ({ ink }) => (
    <g stroke={ink} strokeWidth="2.2" {...line}>
      <circle cx="49" cy="15" r="6" fill={BUTTER} />
      <path d="M3 53l19-30 10 14 8-11 21 27z" fill={SKY} />
      <path d="M22 23l-6 9 3.5 2 2.5-2.5 3 2.5 3.5-3z" fill="#fff" strokeWidth="1.8" />
      <path d="M40 26l-4.5 6 3 1.5 2-2 2.5 2 2-2z" fill="#fff" strokeWidth="1.8" />
      <path d="M3 53c10-4 20-4 29-1s20 3 29 1v3H3z" fill={MINT} />
    </g>
  ),
  ticket: ({ ink }) => (
    <g stroke={ink} strokeWidth="2.2" {...line}>
      <path d="M7 19h50v9a4.5 4.5 0 0 0 0 9v9H7v-9a4.5 4.5 0 0 0 0-9z" fill={CREAM} />
      <path d="M43 19v27" fill="none" strokeDasharray="2.5 3" strokeWidth="1.8" />
      <path d="M25 26l2.2 4.4 4.8.7-3.5 3.4.8 4.8-4.3-2.3-4.3 2.3.8-4.8-3.5-3.4 4.8-.7z" fill={PINK} strokeWidth="1.6" />
      <path d="M48 27v11M52 27v11" fill="none" strokeWidth="1.6" />
    </g>
  ),
  globe: ({ ink }) => (
    <g stroke={ink} strokeWidth="2.2" {...line}>
      <circle cx="32" cy="32" r="22" fill={SKY} />
      <path d="M17 21c4-4 10-4 12 0s-2 8 2 10-2 8-6 7-4-6-8-6-4-7 0-11z" fill={MINT} strokeWidth="1.8" />
      <path d="M38 38c4-2 10 0 10 4s-4 7-8 7-6-4-4-8z" fill={MINT} strokeWidth="1.8" />
      <path d="M39 15c4 0 9 2 10 6-5 0-9-2-10-6z" fill={MINT} strokeWidth="1.8" />
      <path d="M17 17c2-2 5-4 8-5" stroke="#fff" strokeWidth="3" fill="none" />
    </g>
  ),

  /* ---------------- Food & cafés ---------------- */
  pizza: ({ ink }) => (
    <g stroke={ink} strokeWidth="2.2" {...line}>
      <path d="M32 58L11 15c14-6 28-6 42 0z" fill={BUTTER} />
      <path d="M9 13c15-7 31-7 46 0l-2.5 5.5c-13-6-28-6-41 0z" fill={PEACH} />
      <circle cx="26" cy="28" r="4" fill={ROSE} strokeWidth="1.8" />
      <circle cx="38" cy="29" r="4" fill={ROSE} strokeWidth="1.8" />
      <circle cx="32" cy="42" r="3.5" fill={ROSE} strokeWidth="1.8" />
      <path d="M22 36c1 3 0 5-1 7" fill="none" stroke={MINT} strokeWidth="2.4" />
    </g>
  ),
  burger: ({ ink }) => (
    <g stroke={ink} strokeWidth="2.2" {...line}>
      <path d="M10 46h44v2c0 4-3 6-7 6H17c-4 0-7-2-7-6z" fill={PEACH} />
      <rect x="9" y="37" width="46" height="8" rx="4" fill={TOAST} />
      <path d="M10 37h44l-5 5-5-3-6 4-6-4-6 4-6-4-5 3z" fill={BUTTER} strokeWidth="1.8" />
      <path d="M8 33c3 3 6 0 9 2s6 0 9 2 6 0 9 2 6 0 9-2 6 0 8-2v2H8z" fill={MINT} strokeWidth="1.8" />
      <path d="M9 31c0-10 10-18 23-18s23 8 23 18z" fill={PEACH} />
      <path d="M22 21l2 1M31 18l2 .5M40 21l2-1M27 25l1.5 1M37 25l1.5-.5" stroke="#fff" strokeWidth="2.2" fill="none" />
    </g>
  ),
  donut: ({ ink }) => (
    <g stroke={ink} strokeWidth="2.2" {...line}>
      <circle cx="32" cy="34" r="21" fill={PEACH} />
      <path d="M14 30c0-10 8-17 18-17s18 7 18 17c0 4-2 5-4 4s-3 3-6 2-3 3-6 3-4-3-7-2-4-3-6-2-3 2-5 1-2-3-2-6z" fill={BLUSH} />
      <ellipse cx="32" cy="31" rx="7" ry="5.5" fill="#fff" />
      <path d="M21 22l3 1M41 20l2 2.5M45 29l1 3M19 30l2-2M30 17l3 .5" stroke={ink} strokeWidth="2.4" fill="none" />
      <path d="M22 22l2 .8" stroke={SKY} strokeWidth="1.6" />
    </g>
  ),
  icecream: ({ ink }) => (
    <g stroke={ink} strokeWidth="2.2" {...line}>
      <path d="M21 33l11 25 11-25z" fill={PEACH} />
      <path d="M25 37l12 9M39 37l-12 9M28 44l7 6" fill="none" strokeWidth="1.5" />
      <path d="M19 33c-3 0-4-4-2-7 0-8 7-13 15-13s15 5 15 13c2 3 1 7-2 7-1 3-4 3-5 1-2 3-5 3-7 0-2 3-5 3-7 0-2 2-5 2-7-1z" fill={BLUSH} />
      <circle cx="32" cy="11" r="3.5" fill={ROSE} />
      <path d="M32 7.5c1-2 2.5-3 4-3.5" fill="none" strokeWidth="1.6" />
      <Face ink={ink} x={32} y={23} />
    </g>
  ),
  boba: ({ ink }) => (
    <g stroke={ink} strokeWidth="2.2" {...line}>
      <path d="M34 17l7-13h5l-7 13z" fill={LILAC} />
      <path d="M17 21h30l-4 35H21z" fill={LATTE} />
      <rect x="14" y="16" width="36" height="6" rx="3" fill={BLUSH} />
      {[
        [24, 50],
        [30, 52],
        [36, 50],
        [40, 46],
        [27, 46],
        [33, 46],
      ].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="2.4" fill={ink} stroke="none" />
      ))}
      <Face ink={ink} x={32} y={31} />
    </g>
  ),
  noodles: ({ ink }) => (
    <g stroke={ink} strokeWidth="2.2" {...line}>
      <path d="M41 25L54 5M45 27L60 9" fill="none" strokeWidth="2.6" />
      <path d="M7 29h50c0 15-11 25-25 25S7 44 7 29z" fill={SKY} />
      <ellipse cx="32" cy="29" rx="25" ry="4.5" fill={BUTTER} />
      <path d="M17 29c2-3 4 3 6 0s4 3 6 0 4 3 6 0" fill="none" strokeWidth="1.6" />
      <ellipse cx="44" cy="28.5" rx="5.5" ry="3" fill="#fff" strokeWidth="1.6" />
      <circle cx="44" cy="28.5" r="1.6" fill={BUTTER} strokeWidth="1.2" />
      <path d="M22 20c-2-3 2-5 0-8M30 18c-2-3 2-5 0-8" fill="none" strokeWidth="1.8" />
      <Face ink={ink} x={32} y={41} />
    </g>
  ),
  sushi: ({ ink }) => (
    <g stroke={ink} strokeWidth="2.2" {...line}>
      <rect x="11" y="30" width="42" height="19" rx="9.5" fill="#fff" />
      <path d="M9 33c0-7 7-11 23-11s23 4 23 11c-6-2-14-3-23-3s-17 1-23 3z" fill={PEACH} />
      <path d="M19 25l3 5M28 23l2 6M37 23l-1 6M46 25l-3 5" stroke="#fff" strokeWidth="2" fill="none" />
      <rect x="28" y="22.5" width="8" height="26.5" rx="1" fill="#6F8C73" />
      <Face ink={ink} x={20} y={39} gap={7} />
    </g>
  ),
  croissant: ({ ink }) => (
    <g stroke={ink} strokeWidth="2.2" {...line}>
      <path d="M7 41c2-13 12-23 25-23s23 10 25 23c-4 2-9 0-11-3-2 4-8 6-14 6s-12-2-14-6c-2 3-7 5-11 3z" fill={PEACH} />
      <path d="M21 22c2 6 2 12 0 19M32 18v25M43 22c-2 6-2 12 0 19" fill="none" strokeWidth="1.8" />
      <path d="M24 24c1-2 2-3 4-3.5" stroke="#fff" strokeWidth="2.4" fill="none" />
    </g>
  ),
  avocado: ({ ink }) => (
    <g stroke={ink} strokeWidth="2.2" {...line}>
      <path d="M32 6c9 0 13 10 17 22 4 13 2 29-17 29S11 41 15 28C19 16 23 6 32 6z" fill={MINT} />
      <path d="M32 12c6 0 9 8 12 17 3 10 1 22-12 22S17 39 20 29c3-9 6-17 12-17z" fill="#EEF5C8" strokeWidth="1.8" />
      <circle cx="32" cy="38" r="7.5" fill={TOAST} />
      <Face ink={ink} x={32} y={25} />
    </g>
  ),
  restaurant: ({ ink }) => (
    <g stroke={ink} strokeWidth="2.2" {...line}>
      <circle cx="32" cy="33" r="18" fill="#fff" />
      <circle cx="32" cy="33" r="12" fill={BLUSH} strokeWidth="1.8" />
      <path d="M32 38c-3-3-7-2-7 1 0 4 7 7 7 7s7-3 7-7c0-3-4-4-7-1z" fill={ROSE} strokeWidth="1.6" transform="translate(0 -6)" />
      <path d="M6 12v11c0 3 2 4 3.5 4v25M9.5 12v9M13 12v11c0 3-2 4-3.5 4" fill="none" />
      <path d="M56 52V12c-4 2-6 8-6 17h6" fill={MIST} />
    </g>
  ),
  cookie: ({ ink }) => (
    <g stroke={ink} strokeWidth="2.2" {...line}>
      <path d="M50 16c-3 1-5-1-5-3-3 0-5-2-4-5a22 22 0 1 0 13 12c-2 1-4-1-4-4z" fill={PEACH} />
      {[
        [22, 22],
        [34, 18],
        [18, 36],
        [30, 32],
        [42, 38],
        [28, 46],
        [44, 26],
      ].map(([x, y]) => (
        <path key={`${x}-${y}`} d={`M${x} ${y}l2.5-1 1 2.5-2.5 1z`} fill={ink} strokeWidth="1.4" />
      ))}
    </g>
  ),

  /* ---------------- Shopping ---------------- */
  bag: ({ ink }) => (
    <g stroke={ink} strokeWidth="2.2" {...line}>
      <path d="M23 22v-4a9 9 0 0 1 18 0v4" fill="none" />
      <path d="M11 22h42l-3 33H14z" fill={PINK} />
      <path d="M19 22v4M45 22v4" fill="none" />
      <path d="M32 40c-3-3-7-2-7 1 0 4 7 7 7 7s7-3 7-7c0-3-4-4-7-1z" fill="#fff" strokeWidth="1.8" />
    </g>
  ),
  cart: ({ ink }) => (
    <g stroke={ink} strokeWidth="2.2" {...line}>
      <rect x="22" y="9" width="11" height="11" rx="2" fill={BUTTER} />
      <circle cx="42" cy="14" r="6" fill={MINT} />
      <path d="M14 20h42l-5 19H19z" fill={SKY} />
      <path d="M5 12h7l8 31h31" fill="none" />
      <circle cx="24" cy="50" r="4" fill="#fff" />
      <circle cx="45" cy="50" r="4" fill="#fff" />
    </g>
  ),
  pricetag: ({ ink }) => (
    <g stroke={ink} strokeWidth="2.2" {...line}>
      <path d="M44 16c4-7 11-9 15-6" fill="none" />
      <path d="M8 30L30 8h22v22L30 52a4 4 0 0 1-6 0L8 36a4 4 0 0 1 0-6z" fill={BUTTER} />
      <circle cx="44" cy="16" r="4" fill="#fff" />
      <circle cx="24" cy="29" r="2.6" fill={ROSE} strokeWidth="1.6" />
      <circle cx="34" cy="39" r="2.6" fill={ROSE} strokeWidth="1.6" />
      <path d="M36 27L22 41" fill="none" />
    </g>
  ),
  lipstick: ({ ink }) => (
    <g stroke={ink} strokeWidth="2.2" {...line}>
      <path d="M25 27V15c0-3 4-7 13-9v21z" fill={ROSE} />
      <rect x="23" y="26" width="18" height="9" rx="1.5" fill={BUTTER} />
      <rect x="21" y="34" width="22" height="22" rx="3" fill={LILAC} />
      <path d="M28 12c1-2 3-3 5-4" stroke="#fff" strokeWidth="2.4" fill="none" />
      <path d="M48 14l1.5 3 3 1.5-3 1.5L48 23l-1.5-3-3-1.5 3-1.5z" fill={CREAM} strokeWidth="1.4" />
    </g>
  ),
  wallet: ({ ink }) => (
    <g stroke={ink} strokeWidth="2.2" {...line}>
      <rect x="14" y="10" width="26" height="12" rx="2" fill={SKY} />
      <rect x="8" y="18" width="48" height="34" rx="6" fill={PEACH} />
      <path d="M40 28h16v14H40a7 7 0 0 1 0-14z" fill={BLUSH} />
      <circle cx="41" cy="35" r="2.5" fill="#fff" strokeWidth="1.6" />
    </g>
  ),

  /* ---------------- Pets ---------------- */
  cat: ({ ink }) => (
    <g stroke={ink} strokeWidth="2.2" {...line}>
      <path d="M12 28l1-18 13 9h12l13-9 1 18c2 3 3 6 3 9 0 12-10 19-22 19S10 49 10 37c0-3 1-6 2-9z" fill={LATTE} />
      <path d="M16 15l1 8 5-4zM48 15l-1 8-5-4z" fill={BLUSH} strokeWidth="1.6" />
      <circle cx="24" cy="35" r="2" fill={ink} stroke="none" />
      <circle cx="40" cy="35" r="2" fill={ink} stroke="none" />
      <path d="M30 40h4l-2 2.5z" fill={ROSE} strokeWidth="1.4" />
      <path d="M32 42.5c-1 2-3.5 2.5-5 1M32 42.5c1 2 3.5 2.5 5 1M6 37l10 1M7 43l9-2M58 37l-10 1M57 43l-9-2" fill="none" strokeWidth="1.6" />
      <circle cx="19" cy="41" r="2.6" fill={BLUSH} stroke="none" />
      <circle cx="45" cy="41" r="2.6" fill={BLUSH} stroke="none" />
    </g>
  ),
  dog: ({ ink }) => (
    <g stroke={ink} strokeWidth="2.2" {...line}>
      <ellipse cx="32" cy="35" rx="18" ry="17" fill={LATTE} />
      <path d="M17 20c-7 1-10 14-5 21 4-2 7-11 7-17zM47 20c7 1 10 14 5 21-4-2-7-11-7-17z" fill={TOAST} />
      <ellipse cx="39" cy="31" rx="5.5" ry="6" fill={PEACH} stroke="none" />
      <circle cx="25" cy="32" r="2" fill={ink} stroke="none" />
      <circle cx="39" cy="32" r="2" fill={ink} stroke="none" />
      <ellipse cx="32" cy="39" rx="3.5" ry="2.5" fill={ink} />
      <path d="M32 41.5v3M28 44c2 2 6 2 8 0" fill="none" strokeWidth="1.8" />
      <path d="M30 45.5c0 4 4 4 4 0" fill={ROSE} strokeWidth="1.6" />
    </g>
  ),
  paw: ({ ink }) => (
    <g stroke={ink} strokeWidth="2.2" {...line}>
      <path d="M32 33c8 0 15 7 15 14 0 5-4 7-8 7-3 0-4-2-7-2s-4 2-7 2c-4 0-8-2-8-7 0-7 7-14 15-14z" fill={BLUSH} />
      <ellipse cx="15" cy="30" rx="5" ry="6.5" fill={BLUSH} transform="rotate(-20 15 30)" />
      <ellipse cx="25" cy="18" rx="5" ry="7" fill={BLUSH} transform="rotate(-8 25 18)" />
      <ellipse cx="39" cy="18" rx="5" ry="7" fill={BLUSH} transform="rotate(8 39 18)" />
      <ellipse cx="49" cy="30" rx="5" ry="6.5" fill={BLUSH} transform="rotate(20 49 30)" />
    </g>
  ),
  fish: ({ ink }) => (
    <g stroke={ink} strokeWidth="2.2" {...line}>
      <circle cx="14" cy="16" r="3" fill={MIST} strokeWidth="1.6" />
      <circle cx="21" cy="9" r="2" fill={MIST} strokeWidth="1.4" />
      <path d="M44 32l13-11v24z" fill={PINK} />
      <path d="M8 33c8-13 27-15 38-1-11 13-30 11-38 1z" fill={PEACH} />
      <path d="M26 22c3 3 4 7 3 11" fill="none" strokeWidth="1.8" />
      <circle cx="17" cy="31" r="2" fill={ink} stroke="none" />
      <path d="M33 25c2 0 4 1 5 3" stroke="#fff" strokeWidth="2.2" fill="none" />
    </g>
  ),
  bunny: ({ ink }) => (
    <g stroke={ink} strokeWidth="2.2" {...line}>
      <path d="M24 28c-5-10-5-21-1-24 5 2 7 13 5 24zM40 28c5-10 5-21 1-24-5 2-7 13-5 24z" fill="#fff" />
      <path d="M24.5 23c-2-6-2-12 0-14 2 2 3 8 2 14zM39.5 23c2-6 2-12 0-14-2 2-3 8-2 14z" fill={BLUSH} stroke="none" />
      <circle cx="32" cy="41" r="16" fill="#fff" />
      <circle cx="26" cy="39" r="1.8" fill={ink} stroke="none" />
      <circle cx="38" cy="39" r="1.8" fill={ink} stroke="none" />
      <path d="M30.5 43h3l-1.5 1.8z" fill={ROSE} strokeWidth="1.2" />
      <path d="M32 44.8c-.8 1.6-2.6 2-3.8 1M32 44.8c.8 1.6 2.6 2 3.8 1" fill="none" strokeWidth="1.5" />
      <circle cx="22" cy="44" r="2.6" fill={BLUSH} stroke="none" />
      <circle cx="42" cy="44" r="2.6" fill={BLUSH} stroke="none" />
    </g>
  ),

  /* ---------------- Celebrations ---------------- */
  party: ({ ink }) => (
    <g stroke={ink} strokeWidth="2.2" {...line}>
      <path d="M9 56l11-29 17 17z" fill={BUTTER} />
      <path d="M15 40l7 7M12 48l4 4M18 32l11 11" fill="none" stroke={PINK} strokeWidth="2.6" />
      <path d="M28 22c2-6-2-10 2-14M40 30c5-2 8 2 13-1M36 20c2-4 6-5 9-9" fill="none" stroke={LILAC} strokeWidth="2.6" />
      <rect x="44" y="16" width="5" height="5" rx="1" fill={PINK} strokeWidth="1.4" transform="rotate(20 46 18)" />
      <rect x="50" y="38" width="5" height="5" rx="1" fill={SKY} strokeWidth="1.4" transform="rotate(-15 52 40)" />
      <circle cx="22" cy="12" r="2.6" fill={MINT} strokeWidth="1.4" />
      <circle cx="54" cy="24" r="2.2" fill={BUTTER} strokeWidth="1.4" />
    </g>
  ),
  crown: ({ ink }) => (
    <g stroke={ink} strokeWidth="2.2" {...line}>
      <path d="M10 45L8 19l12 11 12-16 12 16 12-11-2 26z" fill={BUTTER} />
      <rect x="9" y="44" width="46" height="9" rx="2.5" fill={PINK} />
      <circle cx="8" cy="18" r="2.6" fill={BLUSH} strokeWidth="1.6" />
      <circle cx="32" cy="13" r="2.6" fill={BLUSH} strokeWidth="1.6" />
      <circle cx="56" cy="18" r="2.6" fill={BLUSH} strokeWidth="1.6" />
      <path d="M32 31l3 4-3 4-3-4z" fill={SKY} strokeWidth="1.6" />
      <circle cx="20" cy="48.5" r="1.8" fill="#fff" strokeWidth="1.2" />
      <circle cx="44" cy="48.5" r="1.8" fill="#fff" strokeWidth="1.2" />
    </g>
  ),
  trophy: ({ ink }) => (
    <g stroke={ink} strokeWidth="2.2" {...line}>
      <path d="M20 14h-6c0 9 3 13 9 13M44 14h6c0 9-3 13-9 13" fill="none" />
      <path d="M20 9h24v15c0 8-5 14-12 14s-12-6-12-14z" fill={BUTTER} />
      <rect x="29" y="37" width="6" height="8" fill={BUTTER} />
      <rect x="19" y="45" width="26" height="9" rx="2" fill={LILAC} />
      <path d="M32 15l2 4 4.3.6-3.1 3 .7 4.3-3.9-2-3.9 2 .7-4.3-3.1-3 4.3-.6z" fill="#fff" strokeWidth="1.4" />
    </g>
  ),

  /* ---------------- Weather ---------------- */
  rain: ({ ink }) => (
    <g stroke={ink} strokeWidth="2.2" {...line}>
      <path d={CLOUD} fill={MIST} transform="translate(0 -4)" />
      <path d="M20 44c-2.5 4-2.5 6 0 7 2.5-1 2.5-3 0-7zM32 46c-2.5 4-2.5 6 0 7 2.5-1 2.5-3 0-7zM44 44c-2.5 4-2.5 6 0 7 2.5-1 2.5-3 0-7z" fill={SKY} strokeWidth="1.8" />
      <Face ink={ink} x={32} y={24} gap={10} />
    </g>
  ),
  umbrella: ({ ink }) => (
    <g stroke={ink} strokeWidth="2.2" {...line}>
      <path d="M32 32v18c0 4.5 7 4.5 7 0" fill="none" />
      <path d="M5 32C5 18 17 8 32 8s27 10 27 24c-3-3-7-3-9 0-3-3-8-3-11 0-3-3-11-3-14 0-3-3-8-3-11 0-2-3-6-3-9 0z" fill={PINK} />
      <path d="M32 8c-6 6-8 15-7 24M32 8c6 6 8 15 7 24" fill="none" strokeWidth="1.8" />
      <path d="M32 8V4" fill="none" />
    </g>
  ),
  snowflake: ({ ink }) => (
    <g stroke={ink} strokeWidth="2.6" {...line} fill="none">
      {[0, 60, 120].map((r) => (
        <g key={r} transform={`rotate(${r} 32 32)`}>
          <path d="M32 6v52" />
          <path d="M32 14l-5-5M32 14l5-5M32 50l-5 5M32 50l5 5" />
        </g>
      ))}
      <circle cx="32" cy="32" r="6" fill={SKY} strokeWidth="2.2" />
    </g>
  ),
  storm: ({ ink }) => (
    <g stroke={ink} strokeWidth="2.2" {...line}>
      <path d={CLOUD} fill={LILAC} transform="translate(0 -4)" />
      <path d="M31 37l-7 11h6l-3 10 11-14h-6l3-7z" fill={BUTTER} />
    </g>
  ),
  partly: ({ ink }) => (
    <g stroke={ink} strokeWidth="2.2" {...line}>
      {[0, 45, 90, 135, 180, 270, 315].map((r) => (
        <path key={r} d="M40 4v5" transform={`rotate(${r} 40 21)`} fill="none" />
      ))}
      <circle cx="40" cy="21" r="10" fill={BUTTER} />
      <path d="M16 52c-5 0-8-3-8-8s3-8 8-8c1-7 6-11 12-11 7 0 11 4 13 10 5 0 9 4 9 9s-4 8-9 8z" fill="#fff" />
      <Face ink={ink} x={27} y={43} />
    </g>
  ),

  /* ---------------- Hobbies & activities ---------------- */
  dumbbell: ({ ink }) => (
    <g stroke={ink} strokeWidth="2.2" {...line}>
      <rect x="18" y="29" width="28" height="6" rx="2" fill={MIST} />
      <rect x="4" y="24" width="6" height="16" rx="2" fill={LILAC} />
      <rect x="9" y="17" width="10" height="30" rx="3" fill={PINK} />
      <rect x="54" y="24" width="6" height="16" rx="2" fill={LILAC} />
      <rect x="45" y="17" width="10" height="30" rx="3" fill={PINK} />
    </g>
  ),
  headphones: ({ ink }) => (
    <g stroke={ink} strokeWidth="2.2" {...line}>
      <path d="M10 38v-6C10 20 20 10 32 10s22 10 22 22v6h-5v-6c0-9-8-17-17-17s-17 8-17 17v6z" fill={LILAC} />
      <rect x="7" y="33" width="13" height="19" rx="5" fill={PINK} />
      <rect x="44" y="33" width="13" height="19" rx="5" fill={PINK} />
      <path d="M28 44v-6l7-2v6" fill="none" strokeWidth="1.8" />
      <circle cx="26.5" cy="44.5" r="2" fill={ink} stroke="none" />
      <circle cx="33.5" cy="42.5" r="2" fill={ink} stroke="none" />
    </g>
  ),
  gamepad: ({ ink }) => (
    <g stroke={ink} strokeWidth="2.2" {...line}>
      <path d="M15 21h34c7 0 11 7 11 17 0 8-3 14-8 14-4 0-6-4-10-8H22c-4 4-6 8-10 8-5 0-8-6-8-14 0-10 4-17 11-17z" fill={SKY} />
      <path d="M18 29v10M13 34h10" fill="none" strokeWidth="3" />
      <circle cx="44" cy="30" r="2.8" fill={PINK} strokeWidth="1.6" />
      <circle cx="49.5" cy="35.5" r="2.8" fill={BUTTER} strokeWidth="1.6" />
      <circle cx="38.5" cy="35.5" r="2.8" fill={MINT} strokeWidth="1.6" />
    </g>
  ),
  clapper: ({ ink }) => (
    <g stroke={ink} strokeWidth="2.2" {...line}>
      <rect x="8" y="26" width="48" height="28" rx="3" fill={LILAC} />
      <path d="M7 18l46-8 2 10-46 8z" fill="#fff" />
      <path d="M15 16.5l5 9.5M25 14.8l5 9.5M35 13l5 9.5M45 11.3l5 9.5" fill="none" strokeWidth="2.4" />
      <path d="M32 34l2.4 4.8 5.3.8-3.8 3.7.9 5.3-4.8-2.5-4.8 2.5.9-5.3-3.8-3.7 5.3-.8z" fill={BUTTER} strokeWidth="1.6" />
    </g>
  ),
  palette: ({ ink }) => (
    <g stroke={ink} strokeWidth="2.2" {...line}>
      <path d="M32 8C18 8 8 18 8 31s10 22 22 22c4 0 5-3 4-6s0-6 4-6h6c7 0 12-4 12-12C56 17 46 8 32 8z" fill={LATTE} />
      <circle cx="21" cy="23" r="4" fill={PINK} strokeWidth="1.8" />
      <circle cx="33" cy="17" r="4" fill={BUTTER} strokeWidth="1.8" />
      <circle cx="45" cy="23" r="4" fill={SKY} strokeWidth="1.8" />
      <circle cx="17" cy="36" r="4" fill={MINT} strokeWidth="1.8" />
      <circle cx="44" cy="35" r="3" fill="#fff" strokeWidth="1.6" />
    </g>
  ),
  laptop: ({ ink }) => (
    <g stroke={ink} strokeWidth="2.2" {...line}>
      <rect x="12" y="13" width="40" height="29" rx="3" fill={SKY} />
      <rect x="16" y="17" width="32" height="21" rx="1.5" fill="#fff" strokeWidth="1.6" />
      <path d="M32 31c-2.5-2.5-6-1.6-6 .8 0 3.2 6 5.6 6 5.6s6-2.4 6-5.6c0-2.4-3.5-3.3-6-.8z" fill={PINK} strokeWidth="1.6" transform="translate(0 -5)" />
      <path d="M5 44h54l-3 7H8z" fill={LILAC} />
    </g>
  ),

  /* ---------------- Home & everyday ---------------- */
  home: ({ ink }) => (
    <g stroke={ink} strokeWidth="2.2" {...line}>
      <path d="M12 30L32 13l20 17v25H12z" fill={LATTE} />
      <path d="M5 32L32 8l27 24-4 4-23-20L9 36z" fill={PINK} />
      <path d="M27 55V42a5 5 0 0 1 10 0v13z" fill={TOAST} />
      <rect x="40" y="33" width="8" height="8" rx="1.5" fill={SKY} strokeWidth="1.8" />
      <path d="M20 35c-1.8-1.8-4.5-1.2-4.5.6 0 2.4 4.5 4.2 4.5 4.2s4.5-1.8 4.5-4.2c0-1.8-2.7-2.4-4.5-.6z" fill={BLUSH} strokeWidth="1.5" />
    </g>
  ),
  alarm: ({ ink }) => (
    <g stroke={ink} strokeWidth="2.2" {...line}>
      <path d="M19 53l-4 6M45 53l4 6" fill="none" />
      <path d="M8 19a9 9 0 0 1 14-7zM56 19a9 9 0 0 0-14-7z" fill={BUTTER} />
      <circle cx="32" cy="36" r="20" fill={BLUSH} />
      <circle cx="32" cy="36" r="14" fill="#fff" />
      <path d="M32 36v-9M32 36l6 4" fill="none" />
      <circle cx="32" cy="36" r="1.8" fill={ink} stroke="none" />
    </g>
  ),
  calendar: ({ ink }) => (
    <g stroke={ink} strokeWidth="2.2" {...line}>
      <rect x="9" y="14" width="46" height="42" rx="6" fill="#fff" />
      <path d="M9 21a7 7 0 0 1 7-7h32a7 7 0 0 1 7 7v6H9z" fill={PINK} />
      <path d="M21 9v9M43 9v9" fill="none" strokeWidth="2.6" />
      {[
        [18, 35],
        [27, 35],
        [36, 35],
        [18, 45],
        [27, 45],
      ].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="2" fill={LILAC} stroke="none" />
      ))}
      <path d="M45 41c-2.5-2.5-6-1.6-6 .8 0 3.2 6 5.6 6 5.6s6-2.4 6-5.6c0-2.4-3.5-3.3-6-.8z" fill={ROSE} strokeWidth="1.6" />
    </g>
  ),
};
