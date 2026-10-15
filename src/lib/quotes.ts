export type Quote = {
  id: string;
  text: string;
  /** null = original Little Day message */
  author: string | null;
  source?: string;
  theme: "self-care" | "patience" | "consistency" | "rest" | "self-worth" | "small-steps";
  sticker: string;
};

/**
 * Bundled quotes — the app never depends on a network quote service.
 * Attributed quotes are limited to well-documented sources; originals have author = null.
 */
export const QUOTES: Quote[] = [
  { id: "o01", text: "You don't have to do it all today. You just have to do the next small thing.", author: null, theme: "small-steps", sticker: "sparkles" },
  { id: "o02", text: "Rest is not a reward for finishing. It's part of how you get there.", author: null, theme: "rest", sticker: "moon" },
  { id: "o03", text: "A slow day is still a day you showed up for.", author: null, theme: "consistency", sticker: "sun" },
  { id: "o04", text: "Unfinished tasks aren't a verdict on you. They're just tomorrow's list.", author: null, theme: "self-worth", sticker: "heart" },
  { id: "o05", text: "Drink some water. Unclench your jaw. Then begin again.", author: null, theme: "self-care", sticker: "tea" },
  { id: "o06", text: "Five honest minutes beats an hour of worrying about it.", author: null, theme: "small-steps", sticker: "pencil" },
  { id: "o07", text: "Little by little, the garden grows.", author: null, theme: "patience", sticker: "plant" },
  { id: "o08", text: "You are allowed to be both a work in progress and enough.", author: null, theme: "self-worth", sticker: "flower" },
  { id: "o09", text: "Consistency is just kindness to your future self, repeated.", author: null, theme: "consistency", sticker: "star" },
  { id: "o10", text: "Today's goal: be a little gentler with yourself than yesterday.", author: null, theme: "self-care", sticker: "bow" },
  { id: "o11", text: "Ticking one box still counts. Celebrate it.", author: null, theme: "small-steps", sticker: "sparkles" },
  { id: "o12", text: "Clouds pass. So do hard afternoons.", author: null, theme: "patience", sticker: "cloud" },
  { id: "o13", text: "Your worth was never measured in completed tasks.", author: null, theme: "self-worth", sticker: "heart" },
  { id: "o14", text: "Take the break. The list will still be there, and you'll be kinder to it.", author: null, theme: "rest", sticker: "coffee" },
  { id: "o15", text: "Start messy. Tidy later.", author: null, theme: "small-steps", sticker: "pencil" },
  { id: "o16", text: "Some days you bloom, some days you grow roots. Both matter.", author: null, theme: "patience", sticker: "leaf" },
  { id: "o17", text: "Done gently is still done.", author: null, theme: "consistency", sticker: "cherry" },
  { id: "o18", text: "Breathe in for four, out for six. You're doing fine.", author: null, theme: "self-care", sticker: "cloud" },
  { id: "o19", text: "Showing up tired still counts as showing up.", author: null, theme: "consistency", sticker: "moon" },
  { id: "o20", text: "Be proud of the small things nobody else saw you do.", author: null, theme: "self-worth", sticker: "star" },
  { id: "o21", text: "One page, one email, one dish. Momentum loves tiny beginnings.", author: null, theme: "small-steps", sticker: "book" },
  { id: "o22", text: "You can pause without giving up.", author: null, theme: "rest", sticker: "tea" },
  { id: "o23", text: "Make today a soft place to land.", author: null, theme: "self-care", sticker: "rainbow" },
  { id: "o24", text: "Every expert was once a beginner who kept going.", author: null, theme: "consistency", sticker: "sparkles" },
  { id: "o25", text: "It's okay if the only thing you did today was get through it.", author: null, theme: "self-worth", sticker: "heart" },
  {
    id: "a01",
    text: "Almost everything will work again if you unplug it for a few minutes, including you.",
    author: "Anne Lamott",
    source: "TED, 2017",
    theme: "rest",
    sticker: "moon",
  },
  {
    id: "a02",
    text: "Caring for myself is not self-indulgence, it is self-preservation.",
    author: "Audre Lorde",
    source: "A Burst of Light",
    theme: "self-care",
    sticker: "flower",
  },
  { id: "a03", text: "Adopt the pace of nature: her secret is patience.", author: "Ralph Waldo Emerson", theme: "patience", sticker: "leaf" },
  {
    id: "a04",
    text: "I am not afraid of storms, for I am learning how to sail my ship.",
    author: "Louisa May Alcott",
    source: "Little Women",
    theme: "patience",
    sticker: "cloud",
  },
  {
    id: "a05",
    text: "We are what we repeatedly do. Excellence, then, is not an act, but a habit.",
    author: "Will Durant",
    source: "The Story of Philosophy",
    theme: "consistency",
    sticker: "star",
  },
  { id: "a06", text: "The best way out is always through.", author: "Robert Frost", source: "A Servant to Servants", theme: "small-steps", sticker: "sun" },
  { id: "a07", text: "To love oneself is the beginning of a lifelong romance.", author: "Oscar Wilde", source: "An Ideal Husband", theme: "self-worth", sticker: "heart" },
  { id: "a08", text: "Well done is better than well said.", author: "Benjamin Franklin", source: "Poor Richard's Almanack", theme: "small-steps", sticker: "cherry" },
  {
    id: "a09",
    text: "Courage doesn't always roar. Sometimes courage is the quiet voice at the end of the day saying, “I will try again tomorrow.”",
    author: "Mary Anne Radmacher",
    theme: "consistency",
    sticker: "moon",
  },
  {
    id: "a10",
    text: "Rest is not idleness, and to lie sometimes on the grass under trees on a summer's day … is by no means a waste of time.",
    author: "John Lubbock",
    source: "The Use of Life",
    theme: "rest",
    sticker: "plant",
  },
  { id: "a11", text: "You can't use up creativity. The more you use, the more you have.", author: "Maya Angelou", theme: "self-worth", sticker: "sparkles" },
  { id: "a12", text: "Start where you are. Use what you have. Do what you can.", author: "Arthur Ashe", theme: "small-steps", sticker: "pencil" },
  { id: "a13", text: "No act of kindness, no matter how small, is ever wasted.", author: "Aesop", source: "The Lion and the Mouse", theme: "self-care", sticker: "gift" },
  {
    id: "a14",
    text: "What you do makes a difference, and you have to decide what kind of difference you want to make.",
    author: "Jane Goodall",
    theme: "self-worth",
    sticker: "leaf",
  },
];

export const QUOTES_BY_ID = new Map(QUOTES.map((q) => [q.id, q]));

/** Picks a random quote, avoiding `excludeId` (the previously shown quote) when possible. */
export function pickQuote(excludeId?: string | null, random: () => number = Math.random): Quote {
  const pool = QUOTES.length > 1 && excludeId ? QUOTES.filter((q) => q.id !== excludeId) : QUOTES;
  return pool[Math.floor(random() * pool.length) % pool.length];
}

export const AFFIRMATIONS = [
  "I am allowed to take up space and time.",
  "I can do hard things, one small piece at a time.",
  "My pace is valid.",
  "I deserve the same kindness I give others.",
  "I am learning, and that is enough for today.",
  "I can rest without earning it.",
  "Small steps still move me forward.",
  "I trust myself to figure out the next step.",
  "My feelings are information, not instructions.",
  "I'm proud of how far I've come.",
  "Today I choose progress over perfection.",
  "I am more than my productivity.",
];

/** Stable "affirmation of the day" for a given YYYY-MM-DD. */
export function affirmationFor(day: string): string {
  let h = 0;
  for (const c of day) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return AFFIRMATIONS[h % AFFIRMATIONS.length];
}
