import Decimal from "decimal.js";

/**
 * Safe expression evaluator for the calculator. A hand-written tokenizer + recursive-descent
 * parser — no eval, no Function(), no dynamic code. All arithmetic uses decimal.js so
 * 0.1 + 0.2 === 0.3.
 *
 * Grammar (lowest → highest precedence):
 *   expr    := term (("+" | "-") term)*          a ± b%  means a ± (a·b/100), like a pocket calculator
 *   term    := factor (("*" | "/") factor)*      a × b%  means a × (b/100)
 *   factor  := unary ("^" factor)?               right-associative
 *   unary   := ("-" | "+") unary | postfix
 *   postfix := primary "%"?
 *   primary := number | constant | func "(" expr ")" | "(" expr ")"
 */

const Dec = Decimal.clone({ precision: 34, rounding: Decimal.ROUND_HALF_EVEN });
type D = InstanceType<typeof Dec>;

export type CalcResult = { ok: true; value: string } | { ok: false; error: string };

type Token =
  | { t: "num"; v: string }
  | { t: "op"; v: "+" | "-" | "*" | "/" | "^" | "%" }
  | { t: "lp" }
  | { t: "rp" }
  | { t: "id"; v: string };

const MAX_LENGTH = 300;
const MAX_DEPTH = 50;

export const FUNCTIONS = ["sqrt", "sin", "cos", "tan", "log", "ln", "abs"] as const;
const CONSTANTS: Record<string, () => D> = {
  pi: () => Dec.acos(-1),
  π: () => Dec.acos(-1),
  e: () => Dec.exp(1),
};

class CalcError extends Error {}

function tokenize(src: string): Token[] {
  const s = src.replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-").replace(/,/g, "");
  const out: Token[] = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (c === " ") {
      i++;
      continue;
    }
    if (/[0-9.]/.test(c)) {
      let j = i;
      while (j < s.length && /[0-9.]/.test(s[j])) j++;
      const num = s.slice(i, j);
      if (!/^(\d+\.?\d*|\.\d+)$/.test(num)) throw new CalcError("Invalid number");
      out.push({ t: "num", v: num });
      i = j;
      continue;
    }
    if ("+-*/^%".includes(c)) {
      out.push({ t: "op", v: c as "+" });
      i++;
      continue;
    }
    if (c === "(") {
      out.push({ t: "lp" });
      i++;
      continue;
    }
    if (c === ")") {
      out.push({ t: "rp" });
      i++;
      continue;
    }
    if (/[a-zπ]/i.test(c)) {
      let j = i;
      while (j < s.length && /[a-zπ]/i.test(s[j])) j++;
      out.push({ t: "id", v: s.slice(i, j).toLowerCase() });
      i = j;
      continue;
    }
    throw new CalcError(`Unexpected “${c}”`);
  }
  return out;
}

class Parser {
  private pos = 0;
  private depth = 0;
  constructor(
    private tokens: Token[],
    private angle: "deg" | "rad",
  ) {}

  parse(): D {
    if (this.tokens.length === 0) throw new CalcError("Empty expression");
    const v = this.expr();
    if (this.pos < this.tokens.length) throw new CalcError("Unexpected input");
    return v;
  }

  private peek() {
    return this.tokens[this.pos];
  }
  private isOp(v: string) {
    const t = this.peek();
    return t?.t === "op" && t.v === v;
  }

  private enter() {
    if (++this.depth > MAX_DEPTH) throw new CalcError("Expression is too deeply nested");
  }

  private expr(): D {
    this.enter();
    let left = this.term();
    while (this.isOp("+") || this.isOp("-")) {
      const op = (this.tokens[this.pos++] as { v: string }).v;
      const { value, percent } = this.termWithPercent();
      const right = percent ? left.mul(value).div(100) : value;
      left = op === "+" ? left.plus(right) : left.minus(right);
    }
    this.depth--;
    return left;
  }

  /** Parses a term and reports whether it was a bare percentage (e.g. "10%"). */
  private termWithPercent(): { value: D; percent: boolean } {
    const start = this.pos;
    const value = this.term();
    const consumed = this.tokens.slice(start, this.pos);
    const last = consumed[consumed.length - 1];
    const bare =
      last?.t === "op" &&
      last.v === "%" &&
      consumed.slice(0, -1).every((t) => t.t === "num" || t.t === "lp" || t.t === "rp");
    // value already had /100 applied by postfix; undo for the "a ± b%" rule
    return bare ? { value: value.mul(100), percent: true } : { value, percent: false };
  }

  private term(): D {
    let left = this.factor();
    while (this.isOp("*") || this.isOp("/")) {
      const op = (this.tokens[this.pos++] as { v: string }).v;
      const right = this.factor();
      if (op === "/") {
        if (right.isZero()) throw new CalcError("Can't divide by zero");
        left = left.div(right);
      } else {
        left = left.mul(right);
      }
    }
    return left;
  }

  private factor(): D {
    const base = this.unary();
    if (this.isOp("^")) {
      this.pos++;
      const exp = this.factor();
      if (exp.abs().gt(1000)) throw new CalcError("Exponent is too large");
      if (base.isNeg() && !exp.isInteger()) throw new CalcError("Result is not a real number");
      return base.pow(exp);
    }
    return base;
  }

  private unary(): D {
    if (this.isOp("-")) {
      this.pos++;
      return this.unary().neg();
    }
    if (this.isOp("+")) {
      this.pos++;
      return this.unary();
    }
    return this.postfix();
  }

  private postfix(): D {
    let v = this.primary();
    while (this.isOp("%")) {
      this.pos++;
      v = v.div(100);
    }
    return v;
  }

  private primary(): D {
    const t = this.tokens[this.pos++];
    if (!t) throw new CalcError("Incomplete expression");
    if (t.t === "num") return new Dec(t.v);
    if (t.t === "lp") {
      const v = this.expr();
      if (this.peek()?.t !== "rp") throw new CalcError("Missing closing parenthesis");
      this.pos++;
      return v;
    }
    if (t.t === "id") {
      if (CONSTANTS[t.v]) return CONSTANTS[t.v]();
      if ((FUNCTIONS as readonly string[]).includes(t.v)) {
        if (this.peek()?.t !== "lp") throw new CalcError(`${t.v} needs parentheses`);
        this.pos++;
        const arg = this.expr();
        if (this.peek()?.t !== "rp") throw new CalcError("Missing closing parenthesis");
        this.pos++;
        return this.apply(t.v, arg);
      }
      throw new CalcError(`Unknown name “${t.v}”`);
    }
    throw new CalcError("Unexpected symbol");
  }

  private apply(fn: string, x: D): D {
    const rad = () => (this.angle === "deg" ? x.mul(Dec.acos(-1)).div(180) : x);
    switch (fn) {
      case "sqrt":
        if (x.isNeg()) throw new CalcError("Can't take the square root of a negative number");
        return x.sqrt();
      case "abs":
        return x.abs();
      case "ln":
        if (x.lte(0)) throw new CalcError("ln needs a positive number");
        return x.ln();
      case "log":
        if (x.lte(0)) throw new CalcError("log needs a positive number");
        return Dec.log10(x);
      case "sin":
        return Dec.sin(rad());
      case "cos":
        return Dec.cos(rad());
      case "tan": {
        const c = Dec.cos(rad());
        if (c.abs().lt("1e-30")) throw new CalcError("tan is undefined here");
        return Dec.tan(rad());
      }
    }
    throw new CalcError("Unknown function");
  }
}

/** Formats a result: trims to 12 significant digits for display and removes trailing zeros. */
export function formatResult(v: D | string): string {
  const d = new Dec(v);
  if (d.isZero()) return "0";
  const rounded = d.toSignificantDigits(12);
  const abs = rounded.abs();
  if (abs.gte("1e15") || abs.lt("1e-9")) return rounded.toExponential().replace(/\.?0+e/, "e");
  return rounded.toFixed();
}

export function evaluate(expression: string, opts: { angle?: "deg" | "rad" } = {}): CalcResult {
  if (expression.length > MAX_LENGTH) return { ok: false, error: "Expression is too long" };
  try {
    const value = new Parser(tokenize(expression), opts.angle ?? "deg").parse();
    if (!value.isFinite()) return { ok: false, error: "Result is too large" };
    return { ok: true, value: formatResult(value) };
  } catch (e) {
    if (e instanceof CalcError) return { ok: false, error: e.message };
    return { ok: false, error: "Couldn't calculate that" };
  }
}
