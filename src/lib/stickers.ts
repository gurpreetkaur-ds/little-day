export type LibrarySticker = { key: string; label: string; keywords: string[] };

export const STICKERS: LibrarySticker[] = [
  { key: "star", label: "Star", keywords: ["star", "favorite", "gold", "achievement"] },
  { key: "sparkles", label: "Sparkles", keywords: ["sparkle", "magic", "shine", "new"] },
  { key: "flower", label: "Flower", keywords: ["flower", "bloom", "spring", "daisy"] },
  { key: "tulip", label: "Tulip", keywords: ["tulip", "flower", "garden"] },
  { key: "heart", label: "Heart", keywords: ["heart", "love", "care"] },
  { key: "bow", label: "Bow", keywords: ["bow", "ribbon", "cute", "gift"] },
  { key: "book", label: "Book", keywords: ["book", "study", "read", "school"] },
  { key: "pencil", label: "Pencil", keywords: ["pencil", "write", "homework", "notes"] },
  { key: "coffee", label: "Coffee", keywords: ["coffee", "cup", "cafe", "morning"] },
  { key: "tea", label: "Tea", keywords: ["tea", "mug", "cozy", "calm"] },
  { key: "plant", label: "Plant", keywords: ["plant", "pot", "green", "grow"] },
  { key: "leaf", label: "Leaf", keywords: ["leaf", "nature", "sage"] },
  { key: "cloud", label: "Cloud", keywords: ["cloud", "sky", "dream", "weather"] },
  { key: "sun", label: "Sun", keywords: ["sun", "morning", "sunny", "bright"] },
  { key: "moon", label: "Moon", keywords: ["moon", "night", "sleep", "rest"] },
  { key: "rainbow", label: "Rainbow", keywords: ["rainbow", "happy", "color"] },
  { key: "cake", label: "Cake", keywords: ["cake", "birthday", "party", "celebrate"] },
  { key: "gift", label: "Gift", keywords: ["gift", "present", "birthday"] },
  { key: "cherry", label: "Cherries", keywords: ["cherry", "fruit", "cute"] },
  { key: "strawberry", label: "Strawberry", keywords: ["strawberry", "fruit", "sweet"] },
  { key: "balloon", label: "Balloon", keywords: ["balloon", "party", "birthday"] },
  { key: "envelope", label: "Letter", keywords: ["letter", "mail", "email", "envelope"] },
  { key: "music", label: "Music", keywords: ["music", "note", "song", "playlist"] },
  { key: "coin", label: "Coin", keywords: ["coin", "money", "savings", "bill"] },
];

export const STICKER_KEYS = new Set(STICKERS.map((s) => s.key));

export const STICKER_SIZES = { sm: 28, md: 40, lg: 56 } as const;
export const STICKER_POSITIONS = ["top-right", "top-left", "bottom-right", "bottom-left"] as const;

/** Validates a sticker reference: "lib:<key>" or "custom:<uuid>". */
export function isValidStickerRef(ref: string): boolean {
  if (ref.startsWith("lib:")) return STICKER_KEYS.has(ref.slice(4));
  return /^custom:[0-9a-f-]{36}$/.test(ref);
}

/** Coordinated pastel colors used for tasks, categories and events. */
export const COLORS = {
  blush: { label: "Blush", swatch: "oklch(0.86 0.06 10)" },
  peach: { label: "Peach", swatch: "oklch(0.87 0.07 55)" },
  butter: { label: "Butter", swatch: "oklch(0.93 0.08 95)" },
  sage: { label: "Sage", swatch: "oklch(0.86 0.06 145)" },
  sky: { label: "Sky", swatch: "oklch(0.86 0.05 240)" },
  lavender: { label: "Lavender", swatch: "oklch(0.84 0.06 300)" },
  stone: { label: "Stone", swatch: "oklch(0.88 0.01 80)" },
} as const;

export type ColorKey = keyof typeof COLORS;
export const COLOR_KEYS = Object.keys(COLORS) as ColorKey[];
export const isColorKey = (c: unknown): c is ColorKey => typeof c === "string" && c in COLORS;
