import type { SentimentAnalysis, SentimentLabel } from "./types";

/**
 * Deterministic, offline sentiment analysis used when the AI provider is unavailable,
 * unconfigured, or returns something that fails validation. Lexicon-based with simple
 * negation handling ("not tired" doesn't count as tired). Same input → same output.
 */

const LEXICON: Record<Exclude<SentimentLabel, "calm">, Record<string, number>> = {
  positive: {
    happy: 2, excited: 2, motivated: 2.5, proud: 2, great: 1.5, good: 1, grateful: 2, thankful: 2,
    accomplished: 2, productive: 2, energized: 2, hopeful: 1.5, confident: 2, ready: 1, love: 1.5,
    wonderful: 2, amazing: 2, finished: 1, done: 0.5, progress: 1.5, inspired: 2, joy: 2, glad: 1.5,
    yay: 2, awesome: 2, focused: 1.5,
  },
  stressed: {
    overwhelmed: 3, stressed: 3, stress: 2.5, anxious: 2.5, panic: 3, pressure: 2, deadline: 1.5,
    deadlines: 1.5, "too much": 2.5, "so much": 2, behind: 1.5, worried: 2, worry: 2, nervous: 2,
    rushing: 1.5, swamped: 2.5, busy: 1, chaos: 2, "don't know where to start": 3,
    "where to start": 2, juggling: 1.5, tense: 2,
  },
  frustrated: {
    frustrated: 3, annoyed: 2.5, angry: 2.5, irritated: 2.5, mad: 2, ugh: 2, hate: 2, stuck: 1.5,
    "fed up": 3, unfair: 2, furious: 3, "nothing works": 2.5, broken: 1, again: 0.5, argh: 2,
  },
  tired: {
    tired: 3, exhausted: 3, sleepy: 2.5, drained: 3, "no energy": 3, fatigue: 2.5, fatigued: 2.5,
    "worn out": 3, burnt: 2, burned: 2, "low energy": 3, sluggish: 2, "can't focus": 2, weary: 2.5,
    "didn't sleep": 2.5, insomnia: 2,
  },
  discouraged: {
    discouraged: 3, sad: 2, hopeless: 3, lost: 2, unsure: 2, uncertain: 2, confused: 1.5, doubt: 2,
    failing: 2.5, failure: 2.5, "give up": 3, pointless: 2.5, worthless: 3, lonely: 2, down: 1.5,
    "not good enough": 3, "can't do": 2, behind: 1, disappointed: 2.5, defeated: 3, meh: 1,
  },
};

const NEGATIONS = new Set(["not", "no", "never", "isn't", "wasn't", "don't", "didn't", "hardly", "barely", "less"]);

const RESPONSES: Record<
  SentimentLabel,
  { explanation: string; nextStep: string; message: string; suggestBreak: boolean; suggestBreakdown: boolean }
> = {
  positive: {
    explanation: "Your words sound upbeat — there's energy and some pride in what you wrote.",
    nextStep: "Use this momentum on one meaningful task, then pause to notice what you've done.",
    message: "Love this for you. Enjoy the good energy — you earned it. 🌞",
    suggestBreak: false,
    suggestBreakdown: false,
  },
  calm: {
    explanation: "Your reflection reads as steady and even — no strong signals either way.",
    nextStep: "Pick the next small thing on your list and give it a gentle start.",
    message: "A calm day is a good day to make quiet progress. 🍃",
    suggestBreak: false,
    suggestBreakdown: false,
  },
  stressed: {
    explanation: "It sounds like a lot is competing for your attention, and that can feel heavy.",
    nextStep: "Choose one task that takes less than five minutes, and start there.",
    message: "You don't need to finish everything at once. One small step is enough for now. 🌊",
    suggestBreak: true,
    suggestBreakdown: true,
  },
  frustrated: {
    explanation: "There's some frustration in what you wrote — something isn't going the way you hoped.",
    nextStep: "Step away for a few minutes, then try one different approach or ask for help.",
    message: "Frustration means you care. It's okay to pause and come back fresh. 🌧️",
    suggestBreak: true,
    suggestBreakdown: false,
  },
  tired: {
    explanation: "Your words suggest low energy or tiredness today.",
    nextStep: "Pick one easy task, drink some water, and let the rest wait if it can.",
    message: "Rest is productive too. Be gentle with yourself today. 🌙",
    suggestBreak: true,
    suggestBreakdown: true,
  },
  discouraged: {
    explanation: "It sounds like you're feeling unsure or a bit down about how things are going.",
    nextStep: "Write down one thing you did today, however small. Then choose one tiny next step.",
    message: "Progress isn't always visible, but it's still happening. You're doing better than you think. 🌱",
    suggestBreak: false,
    suggestBreakdown: true,
  },
};

function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[’]/g, "'")
    .replace(/[^a-z' ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function scoreText(text: string): Record<SentimentLabel, number> {
  const norm = ` ${normalize(text)} `;
  const words = norm.trim().split(" ");
  const scores: Record<SentimentLabel, number> = {
    positive: 0, calm: 0, stressed: 0, frustrated: 0, tired: 0, discouraged: 0,
  };

  for (const [label, terms] of Object.entries(LEXICON) as [Exclude<SentimentLabel, "calm">, Record<string, number>][]) {
    for (const [term, weight] of Object.entries(terms)) {
      if (term.includes(" ")) {
        let idx = norm.indexOf(` ${term} `);
        while (idx !== -1) {
          scores[label] += weight;
          idx = norm.indexOf(` ${term} `, idx + 1);
        }
        continue;
      }
      words.forEach((w, i) => {
        if (w !== term) return;
        const negated = [words[i - 1], words[i - 2]].some((p) => p && NEGATIONS.has(p));
        if (!negated) scores[label] += weight;
        else if (label !== "positive") scores.calm += weight * 0.5;
        else scores.discouraged += weight * 0.5;
      });
    }
  }
  return scores;
}

export function analyzeFallback(text: string): SentimentAnalysis {
  const scores = scoreText(text);
  const ranked = (Object.entries(scores) as [SentimentLabel, number][]).sort((a, b) => b[1] - a[1]);
  const [topLabel, topScore] = ranked[0];
  const total = ranked.reduce((acc, [, s]) => acc + s, 0);

  let label: SentimentLabel = topScore >= 1.5 ? topLabel : "calm";
  if (topScore === 0) label = "calm";

  // Confidence grows with signal strength and how dominant the top label is.
  const dominance = total > 0 ? topScore / total : 0;
  const strength = Math.min(1, topScore / 6);
  const confidence =
    label === "calm" && topScore < 1.5
      ? 0.45
      : Math.round(Math.min(0.9, 0.35 + 0.35 * dominance + 0.2 * strength) * 100) / 100;

  return { label, confidence, ...RESPONSES[label], source: "fallback" };
}

export { RESPONSES as FALLBACK_RESPONSES };
