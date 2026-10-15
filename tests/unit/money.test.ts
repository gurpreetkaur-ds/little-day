import { describe, expect, it } from "vitest";
import {
  currencyDigits,
  formatMoney,
  parseAmount,
  percentChange,
  splitMinor,
  summarize,
} from "@/lib/money";

describe("money", () => {
  it("knows minor digits per currency", () => {
    expect(currencyDigits("USD")).toBe(2);
    expect(currencyDigits("JPY")).toBe(0);
    expect(currencyDigits("BHD")).toBe(3);
  });

  it("parses amounts into exact minor units", () => {
    expect(parseAmount("12.30", "USD")).toEqual({ ok: true, minor: 1230 });
    expect(parseAmount("1,234.56", "USD")).toEqual({ ok: true, minor: 123456 });
    expect(parseAmount("0.29", "USD")).toEqual({ ok: true, minor: 29 });
    expect(parseAmount("500", "JPY")).toEqual({ ok: true, minor: 500 });
    expect(parseAmount("1.005", "BHD")).toEqual({ ok: true, minor: 1005 });
  });

  it("rejects invalid amounts", () => {
    expect(parseAmount("-5", "USD").ok).toBe(false);
    expect(parseAmount("0", "USD").ok).toBe(false);
    expect(parseAmount("1.234", "USD").ok).toBe(false);
    expect(parseAmount("5.5", "JPY").ok).toBe(false);
    expect(parseAmount("abc", "USD").ok).toBe(false);
    expect(parseAmount("1e5", "USD").ok).toBe(false);
  });

  it("formats without float drift", () => {
    expect(formatMoney(123456, "USD")).toBe("$1,234.56");
    expect(formatMoney(500, "JPY")).toBe("¥500");
    expect(formatMoney(-1999, "EUR", { locale: "en-US" })).toBe("-€19.99");
  });

  it("summarizes income, expenses, net and savings rate", () => {
    const s = summarize([
      { type: "income", amountMinor: 300000 },
      { type: "expense", amountMinor: 10 },
      { type: "expense", amountMinor: 20 },
      { type: "expense", amountMinor: 89970 },
    ]);
    expect(s).toEqual({ incomeMinor: 300000, expenseMinor: 90000, netMinor: 210000, savingsRate: 70 });
    expect(summarize([{ type: "expense", amountMinor: 5 }]).savingsRate).toBeNull();
  });

  it("computes changes and exact splits", () => {
    expect(percentChange(150, 100)).toBe(50);
    expect(percentChange(5, 0)).toBeNull();
    expect(splitMinor(1000, 3)).toEqual([334, 333, 333]);
    expect(splitMinor(1000, 3).reduce((a, b) => a + b)).toBe(1000);
  });
});
