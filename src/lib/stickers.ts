export const STICKER_CATEGORIES = {
  cute: { label: "Cute", emoji: "🎀" },
  food: { label: "Food & café", emoji: "🍰" },
  travel: { label: "Travel & places", emoji: "✈️" },
  shopping: { label: "Shopping", emoji: "🛍️" },
  pets: { label: "Pets", emoji: "🐾" },
  celebrate: { label: "Celebrate", emoji: "🎉" },
  weather: { label: "Weather", emoji: "🌦️" },
  nature: { label: "Nature", emoji: "🌿" },
  hobbies: { label: "Hobbies", emoji: "🎧" },
  everyday: { label: "Everyday", emoji: "🏡" },
} as const;
export type StickerCategory = keyof typeof STICKER_CATEGORIES;

export type LibrarySticker = { key: string; label: string; keywords: string[]; category: StickerCategory };

export const STICKERS: LibrarySticker[] = [
  // Cute
  { key: "star", label: "Star", keywords: ["star", "favorite", "gold", "achievement"], category: "cute" },
  { key: "sparkles", label: "Sparkles", keywords: ["sparkle", "magic", "shine", "new"], category: "cute" },
  { key: "heart", label: "Heart", keywords: ["heart", "love", "care"], category: "cute" },
  { key: "bow", label: "Bow", keywords: ["bow", "ribbon", "cute", "gift"], category: "cute" },
  // Food & café
  { key: "coffee", label: "Coffee", keywords: ["coffee", "cup", "cafe", "morning", "latte"], category: "food" },
  { key: "tea", label: "Tea", keywords: ["tea", "mug", "cozy", "calm"], category: "food" },
  { key: "boba", label: "Bubble tea", keywords: ["boba", "bubble tea", "drink", "cafe", "milk tea"], category: "food" },
  { key: "croissant", label: "Croissant", keywords: ["croissant", "breakfast", "bakery", "brunch", "cafe"], category: "food" },
  { key: "pizza", label: "Pizza", keywords: ["pizza", "food", "dinner", "takeout", "italian"], category: "food" },
  { key: "burger", label: "Burger", keywords: ["burger", "food", "lunch", "fast food", "takeout"], category: "food" },
  { key: "noodles", label: "Ramen", keywords: ["ramen", "noodles", "soup", "dinner", "food"], category: "food" },
  { key: "sushi", label: "Sushi", keywords: ["sushi", "japanese", "dinner", "food"], category: "food" },
  { key: "restaurant", label: "Restaurant", keywords: ["restaurant", "dinner", "eat out", "date", "food", "plate", "meal"], category: "food" },
  { key: "avocado", label: "Avocado", keywords: ["avocado", "healthy", "brunch", "food"], category: "food" },
  { key: "donut", label: "Donut", keywords: ["donut", "doughnut", "sweet", "treat", "dessert"], category: "food" },
  { key: "icecream", label: "Ice cream", keywords: ["ice cream", "dessert", "summer", "treat", "sweet"], category: "food" },
  { key: "cookie", label: "Cookie", keywords: ["cookie", "bake", "sweet", "snack", "treat"], category: "food" },
  { key: "cherry", label: "Cherries", keywords: ["cherry", "fruit", "cute"], category: "food" },
  { key: "strawberry", label: "Strawberry", keywords: ["strawberry", "fruit", "sweet"], category: "food" },
  // Travel & places
  { key: "pin", label: "Location pin", keywords: ["location", "pin", "place", "map", "here", "visit"], category: "travel" },
  { key: "plane", label: "Airplane", keywords: ["airplane", "plane", "flight", "travel", "trip", "airport"], category: "travel" },
  { key: "suitcase", label: "Suitcase", keywords: ["suitcase", "luggage", "travel", "trip", "packing", "holiday"], category: "travel" },
  { key: "map", label: "Map", keywords: ["map", "route", "adventure", "explore", "travel"], category: "travel" },
  { key: "camera", label: "Camera", keywords: ["camera", "photo", "memory", "picture", "travel"], category: "travel" },
  { key: "car", label: "Car", keywords: ["car", "drive", "road trip", "commute"], category: "travel" },
  { key: "palm", label: "Beach", keywords: ["beach", "palm", "vacation", "holiday", "summer", "island"], category: "travel" },
  { key: "mountain", label: "Mountains", keywords: ["mountain", "hike", "nature", "outdoors", "travel"], category: "travel" },
  { key: "ticket", label: "Ticket", keywords: ["ticket", "concert", "movie", "show", "event", "boarding pass"], category: "travel" },
  { key: "globe", label: "Globe", keywords: ["globe", "world", "travel", "international"], category: "travel" },
  // Shopping
  { key: "bag", label: "Shopping bag", keywords: ["shopping", "bag", "store", "haul", "buy"], category: "shopping" },
  { key: "cart", label: "Groceries", keywords: ["cart", "groceries", "supermarket", "shopping", "food shop"], category: "shopping" },
  { key: "pricetag", label: "Sale tag", keywords: ["sale", "price", "tag", "deal", "discount"], category: "shopping" },
  { key: "lipstick", label: "Lipstick", keywords: ["lipstick", "makeup", "beauty", "self-care"], category: "shopping" },
  { key: "wallet", label: "Wallet", keywords: ["wallet", "money", "pay", "budget", "card"], category: "shopping" },
  { key: "coin", label: "Coin", keywords: ["coin", "money", "savings", "bill"], category: "shopping" },
  // Pets
  { key: "cat", label: "Cat", keywords: ["cat", "kitty", "pet", "meow"], category: "pets" },
  { key: "dog", label: "Dog", keywords: ["dog", "puppy", "pet", "walk", "woof"], category: "pets" },
  { key: "paw", label: "Paw print", keywords: ["paw", "pet", "vet", "animal"], category: "pets" },
  { key: "bunny", label: "Bunny", keywords: ["bunny", "rabbit", "pet", "cute"], category: "pets" },
  { key: "fish", label: "Fish", keywords: ["fish", "pet", "aquarium", "sea"], category: "pets" },
  // Celebrate
  { key: "party", label: "Party popper", keywords: ["party", "celebrate", "confetti", "congrats", "yay"], category: "celebrate" },
  { key: "cake", label: "Cake", keywords: ["cake", "birthday", "party", "celebrate"], category: "celebrate" },
  { key: "gift", label: "Gift", keywords: ["gift", "present", "birthday"], category: "celebrate" },
  { key: "balloon", label: "Balloon", keywords: ["balloon", "party", "birthday"], category: "celebrate" },
  { key: "crown", label: "Crown", keywords: ["crown", "queen", "princess", "best", "win"], category: "celebrate" },
  { key: "trophy", label: "Trophy", keywords: ["trophy", "win", "award", "achievement", "goal"], category: "celebrate" },
  // Weather
  { key: "sun", label: "Sun", keywords: ["sun", "morning", "sunny", "bright", "weather"], category: "weather" },
  { key: "partly", label: "Partly sunny", keywords: ["partly cloudy", "weather", "mild", "sun", "cloud"], category: "weather" },
  { key: "cloud", label: "Cloud", keywords: ["cloud", "sky", "dream", "weather"], category: "weather" },
  { key: "rain", label: "Rain", keywords: ["rain", "rainy", "weather", "drizzle"], category: "weather" },
  { key: "umbrella", label: "Umbrella", keywords: ["umbrella", "rain", "weather"], category: "weather" },
  { key: "storm", label: "Storm", keywords: ["storm", "thunder", "lightning", "weather"], category: "weather" },
  { key: "snowflake", label: "Snowflake", keywords: ["snow", "winter", "cold", "weather", "christmas"], category: "weather" },
  { key: "rainbow", label: "Rainbow", keywords: ["rainbow", "happy", "color", "weather"], category: "weather" },
  { key: "moon", label: "Moon", keywords: ["moon", "night", "sleep", "rest"], category: "weather" },
  // Nature
  { key: "flower", label: "Flower", keywords: ["flower", "bloom", "spring", "daisy"], category: "nature" },
  { key: "tulip", label: "Tulip", keywords: ["tulip", "flower", "garden"], category: "nature" },
  { key: "plant", label: "Plant", keywords: ["plant", "pot", "green", "grow"], category: "nature" },
  { key: "leaf", label: "Leaf", keywords: ["leaf", "nature", "sage"], category: "nature" },
  // Hobbies
  { key: "music", label: "Music", keywords: ["music", "note", "song", "playlist"], category: "hobbies" },
  { key: "headphones", label: "Headphones", keywords: ["headphones", "music", "podcast", "listen"], category: "hobbies" },
  { key: "clapper", label: "Movie night", keywords: ["movie", "film", "cinema", "netflix", "show"], category: "hobbies" },
  { key: "gamepad", label: "Games", keywords: ["game", "gaming", "play", "controller"], category: "hobbies" },
  { key: "palette", label: "Art", keywords: ["art", "paint", "draw", "creative", "craft"], category: "hobbies" },
  { key: "dumbbell", label: "Workout", keywords: ["gym", "workout", "exercise", "fitness", "lift"], category: "hobbies" },
  { key: "book", label: "Book", keywords: ["book", "study", "read", "school"], category: "hobbies" },
  // Everyday
  { key: "home", label: "Home", keywords: ["home", "house", "cozy", "chores", "family"], category: "everyday" },
  { key: "alarm", label: "Alarm clock", keywords: ["alarm", "clock", "wake up", "time", "deadline", "reminder"], category: "everyday" },
  { key: "calendar", label: "Calendar", keywords: ["calendar", "date", "plan", "schedule", "appointment"], category: "everyday" },
  { key: "laptop", label: "Laptop", keywords: ["laptop", "work", "computer", "study", "online"], category: "everyday" },
  { key: "pencil", label: "Pencil", keywords: ["pencil", "write", "homework", "notes"], category: "everyday" },
  { key: "envelope", label: "Letter", keywords: ["letter", "mail", "email", "envelope"], category: "everyday" },
];

export const STICKERS_BY_KEY = new Map(STICKERS.map((s) => [s.key, s]));

/** Library stickers matching a search term (label, keywords or category name). */
export function searchStickers(q: string, category?: StickerCategory | null): LibrarySticker[] {
  const term = q.trim().toLowerCase();
  return STICKERS.filter(
    (s) =>
      (!category || s.category === category) &&
      (!term ||
        s.label.toLowerCase().includes(term) ||
        s.keywords.some((k) => k.includes(term)) ||
        STICKER_CATEGORIES[s.category].label.toLowerCase().includes(term)),
  );
}

/** Inline sticker token used inside notes and journal text, e.g. "Brunch at the café :croissant:". */
export const INLINE_STICKER_RE = /:([a-z]+):/g;
export const inlineStickerToken = (key: string) => `:${key}:`;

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
