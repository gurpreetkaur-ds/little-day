import { describe, expect, it } from "vitest";
import { pickQuote, QUOTES } from "@/lib/quotes";
import { analyzeFallback } from "@/lib/sentiment/fallback";
import { sentimentSchema } from "@/lib/sentiment/types";

describe("fallback sentiment", () => {
  it.each([
    ["I have so much to do today and I don't know where to start.", "stressed"],
    ["Feeling really motivated and proud of my progress!", "positive"],
    ["I'm exhausted and have no energy at all", "tired"],
    ["Ugh, nothing works and I'm so frustrated", "frustrated"],
    ["I feel like giving up, I'm not good enough", "discouraged"],
    ["Went to the shop and made dinner.", "calm"],
  ])("%s → %s", (text, label) => {
    const r = analyzeFallback(text);
    expect(r.label).toBe(label);
    expect(sentimentSchema.safeParse(r).success).toBe(true);
  });

  it("handles negation", () => {
    expect(analyzeFallback("I'm not tired at all today").label).not.toBe("tired");
  });

  it("is deterministic and suggests a breakdown when overwhelmed", () => {
    const a = analyzeFallback("overwhelmed with deadlines");
    expect(a).toEqual(analyzeFallback("overwhelmed with deadlines"));
    expect(a.suggestBreakdown).toBe(true);
    expect(a.nextStep).toMatch(/five minutes/);
  });

  it("never uses guilt language", () => {
    for (const label of ["positive", "calm", "stressed", "frustrated", "tired", "discouraged"]) {
      const r = analyzeFallback(label === "calm" ? "ok" : label);
      expect(`${r.message} ${r.nextStep}`).not.toMatch(/should have|lazy|failed to|why didn't/i);
    }
  });
});

describe("quotes", () => {
  it("never repeats the immediately previous quote", () => {
    for (const q of QUOTES) {
      for (const r of [0, 0.3, 0.5, 0.99]) expect(pickQuote(q.id, () => r).id).not.toBe(q.id);
    }
  });

  it("has unique ids and a sticker for every quote", () => {
    expect(new Set(QUOTES.map((q) => q.id)).size).toBe(QUOTES.length);
    expect(QUOTES.every((q) => q.sticker)).toBe(true);
    expect(QUOTES.some((q) => q.author === null)).toBe(true);
    expect(QUOTES.some((q) => q.author !== null)).toBe(true);
  });
});
