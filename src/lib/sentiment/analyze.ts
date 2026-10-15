import "server-only";
import { generateText, Output } from "ai";
import { analyzeFallback } from "./fallback";
import { sentimentSchema, type SentimentAnalysis } from "./types";

/**
 * Server-only sentiment analysis. Uses the configured LLM through the Vercel AI Gateway
 * (AI_GATEWAY_API_KEY locally, or OIDC automatically on Vercel). Any failure — missing key,
 * timeout, invalid structured output — falls back to the deterministic analyzer.
 *
 * Privacy: the text is sent only to the configured provider for this single request.
 * Nothing here logs the text, and the result stored by callers never includes it.
 */

export const DEFAULT_AI_MODEL = "anthropic/claude-haiku-5.5";

const SYSTEM = `You are a warm, gentle wellbeing companion inside a personal productivity app.
Classify the broad emotional tone of the user's short reflection into exactly one label:
positive (motivated/upbeat), calm (neutral/steady), stressed (overwhelmed/anxious),
frustrated, tired (low energy), discouraged (uncertain/down).

Rules:
- Never diagnose or name mental-health conditions. Never infer sensitive traits (health, religion, sexuality, ethnicity, politics).
- Explanation: one or two short, plain, nonjudgmental sentences addressed to the user as "you".
- nextStep: one concrete, practical action that takes under 10 minutes.
- message: one supportive sentence celebrating effort over perfection. Never guilt-trip.
- suggestBreak: true if a short break or self-care would help. suggestBreakdown: true if splitting a big task would help.
- confidence: 0–1, lower when the text is short or mixed.
- If the text mentions self-harm or being in danger, use label "discouraged", keep the tone gentle, and set nextStep to reaching out to someone they trust or a local emergency/crisis line.`;

export function aiConfigured(): boolean {
  return Boolean(process.env.AI_GATEWAY_API_KEY || process.env.VERCEL_OIDC_TOKEN || process.env.VERCEL);
}

export async function analyzeSentiment(
  text: string,
  opts: { useAi: boolean; energy?: number },
): Promise<SentimentAnalysis> {
  if (!opts.useAi || !aiConfigured()) return analyzeFallback(text);
  try {
    const { output } = await generateText({
      model: process.env.AI_MODEL || DEFAULT_AI_MODEL,
      system: SYSTEM,
      prompt: `${opts.energy ? `Self-reported energy (1–5): ${opts.energy}\n` : ""}Reflection:\n"""${text}"""`,
      output: Output.object({ schema: sentimentSchema }),
      temperature: 0.2,
      maxOutputTokens: 400,
      abortSignal: AbortSignal.timeout(12_000),
    });
    const parsed = sentimentSchema.safeParse(output);
    if (!parsed.success) return analyzeFallback(text);
    return { ...parsed.data, source: "ai" };
  } catch (err) {
    // Log the failure class only — never the user's text.
    console.warn("[sentiment] AI unavailable, using fallback:", err instanceof Error ? err.name : "unknown");
    return analyzeFallback(text);
  }
}

/** Breaks a big task into small steps (AI when enabled, template otherwise). */
export async function suggestSmallSteps(title: string, useAi: boolean): Promise<{ steps: string[]; source: "ai" | "fallback" }> {
  const fallback = {
    steps: [
      `Open whatever you need for “${title}” (2 min)`,
      "Write down what “done” looks like in one sentence",
      "List the three smallest pieces of work",
      "Do the first piece for just 5 minutes",
      "Take a short break, then decide the next piece",
    ],
    source: "fallback" as const,
  };
  if (!useAi || !aiConfigured()) return fallback;
  try {
    const { z } = await import("zod");
    const { output } = await generateText({
      model: process.env.AI_MODEL || DEFAULT_AI_MODEL,
      system:
        "Break the user's task into 3–6 tiny, concrete, encouraging steps. Each step under 80 characters and doable in under 15 minutes. No numbering.",
      prompt: `Task: ${title}`,
      output: Output.object({ schema: z.object({ steps: z.array(z.string().min(2).max(120)).min(3).max(6) }) }),
      temperature: 0.4,
      maxOutputTokens: 300,
      abortSignal: AbortSignal.timeout(12_000),
    });
    return output?.steps?.length ? { steps: output.steps, source: "ai" } : fallback;
  } catch {
    return fallback;
  }
}
