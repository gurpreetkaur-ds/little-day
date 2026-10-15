import { describe, expect, it } from "vitest";
import { evaluate } from "@/lib/calculator";

const ok = (expr: string, opts?: { angle?: "deg" | "rad" }) => {
  const r = evaluate(expr, opts);
  if (!r.ok) throw new Error(`${expr} → ${r.error}`);
  return r.value;
};

describe("calculator", () => {
  it("respects operator precedence and parentheses", () => {
    expect(ok("2 + 3 * 4")).toBe("14");
    expect(ok("(2 + 3) * 4")).toBe("20");
    expect(ok("10 - 4 - 3")).toBe("3");
    expect(ok("2 ^ 3 ^ 2")).toBe("512");
    expect(ok("-2 ^ 2")).toBe("4");
    expect(ok("8 / 2 * 4")).toBe("16");
  });

  it("uses exact decimal arithmetic", () => {
    expect(ok("0.1 + 0.2")).toBe("0.3");
    expect(ok("1.1 * 3")).toBe("3.3");
    expect(ok("19.99 * 3")).toBe("59.97");
  });

  it("supports calculator-style percentages", () => {
    expect(ok("50%")).toBe("0.5");
    expect(ok("200 + 10%")).toBe("220");
    expect(ok("80 - 25%")).toBe("60");
    expect(ok("200 * 15%")).toBe("30");
  });

  it("accepts display symbols and functions", () => {
    expect(ok("6 × 7")).toBe("42");
    expect(ok("9 ÷ 3")).toBe("3");
    expect(ok("sqrt(16) + abs(-2)")).toBe("6");
    expect(ok("sin(30)")).toBe("0.5");
    expect(ok("log(1000)")).toBe("3");
  });

  it("rejects invalid input safely without executing code", () => {
    for (const bad of ["", "2 +", "(1 + 2", "1 / 0", "alert(1)", "constructor", "1..2", "2 ** 3 ;", "sqrt(-1)"]) {
      const r = evaluate(bad);
      expect(r.ok, bad).toBe(false);
    }
    expect(evaluate("1+".repeat(200) + "1").ok).toBe(false);
    expect(evaluate("(".repeat(60) + "1" + ")".repeat(60)).ok).toBe(false);
  });
});
