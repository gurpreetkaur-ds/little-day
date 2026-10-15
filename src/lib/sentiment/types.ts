import { z } from "zod";

export const SENTIMENT_LABELS = [
  "positive",
  "calm",
  "stressed",
  "frustrated",
  "tired",
  "discouraged",
] as const;

export type SentimentLabel = (typeof SENTIMENT_LABELS)[number];

export const LABEL_META: Record<SentimentLabel, { title: string; emoji: string; tone: string }> = {
  positive: { title: "Positive or motivated", emoji: "🌞", tone: "sage" },
  calm: { title: "Calm or neutral", emoji: "🍃", tone: "sky" },
  stressed: { title: "Stressed or overwhelmed", emoji: "🌊", tone: "lavender" },
  frustrated: { title: "Frustrated", emoji: "🌧️", tone: "peach" },
  tired: { title: "Tired or low-energy", emoji: "🌙", tone: "lavender" },
  discouraged: { title: "Uncertain or discouraged", emoji: "🌱", tone: "blush" },
};

/** Validated shape for every analysis result — AI or fallback. */
export const sentimentSchema = z.object({
  label: z.enum(SENTIMENT_LABELS),
  confidence: z.number().min(0).max(1),
  explanation: z.string().min(1).max(400),
  nextStep: z.string().min(1).max(300),
  message: z.string().min(1).max(300),
  suggestBreak: z.boolean(),
  suggestBreakdown: z.boolean(),
});

export type SentimentAnalysis = z.infer<typeof sentimentSchema> & { source: "ai" | "fallback" };

export const analyzeRequestSchema = z.object({
  text: z.string().trim().min(3, "Write a few words first").max(4000, "Please keep it under 4,000 characters"),
  energy: z.number().int().min(1).max(5).optional(),
  saveAsJournal: z.boolean().optional(),
});
