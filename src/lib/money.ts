import Decimal from "decimal.js";

/**
 * Money is stored as integer minor units (e.g. cents) together with an ISO-4217 currency code.
 * Parsing and derived ratios use decimal.js — never binary floating point — and the number of
 * minor digits comes from Intl so JPY (0), USD (2) and BHD (3) are all handled correctly.
 */

export const MAX_MINOR = 9_000_000_000_000; // well inside Number.MAX_SAFE_INTEGER

export const SUPPORTED_CURRENCIES = [
  "USD", "EUR", "GBP", "CAD", "AUD", "NZD", "INR", "JPY", "CNY", "KRW", "SGD", "HKD",
  "CHF", "SEK", "NOK", "DKK", "PLN", "MXN", "BRL", "ZAR", "AED", "SAR", "BHD", "KWD",
] as const;

export function isCurrency(code: string): boolean {
  if (!/^[A-Z]{3}$/.test(code)) return false;
  try {
    new Intl.NumberFormat("en", { style: "currency", currency: code });
    return true;
  } catch {
    return false;
  }
}

const digitsCache = new Map<string, number>();
export function currencyDigits(currency: string): number {
  let d = digitsCache.get(currency);
  if (d === undefined) {
    d = new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions()
      .maximumFractionDigits ?? 2;
    digitsCache.set(currency, d);
  }
  return d;
}

export type ParseResult = { ok: true; minor: number } | { ok: false; error: string };

/** Parses user input such as "1,234.50" into minor units. Rejects negatives and excess precision. */
export function parseAmount(input: string, currency: string): ParseResult {
  const cleaned = input.trim().replace(/[\s,_]/g, "").replace(/^[^\d.-]+/, "");
  if (!/^\d*\.?\d+$|^\d+\.$/.test(cleaned)) return { ok: false, error: "Enter a valid amount" };
  const value = new Decimal(cleaned);
  const digits = currencyDigits(currency);
  if (value.decimalPlaces() > digits) {
    return {
      ok: false,
      error: digits === 0 ? `${currency} has no decimal places` : `Use at most ${digits} decimal places`,
    };
  }
  const minor = value.mul(new Decimal(10).pow(digits));
  if (minor.lte(0)) return { ok: false, error: "Amount must be greater than zero" };
  if (minor.gt(MAX_MINOR)) return { ok: false, error: "Amount is too large" };
  return { ok: true, minor: minor.toNumber() };
}

/** Minor units → plain decimal string ("1234.50"), exact. */
export function minorToDecimalString(minor: number, currency: string): string {
  const digits = currencyDigits(currency);
  return new Decimal(minor).div(new Decimal(10).pow(digits)).toFixed(digits);
}

export function formatMoney(
  minor: number,
  currency: string,
  opts: { locale?: string; signDisplay?: "auto" | "always" | "exceptZero"; compact?: boolean } = {},
): string {
  const fmt = new Intl.NumberFormat(opts.locale ?? "en-US", {
    style: "currency",
    currency,
    signDisplay: opts.signDisplay ?? "auto",
    ...(opts.compact ? { notation: "compact", maximumFractionDigits: 1 } : {}),
  });
  // Intl.NumberFormat accepts exact decimal strings, which avoids float rounding on display.
  return fmt.format(minorToDecimalString(minor, currency) as unknown as number);
}

export function sumMinor(values: Array<number | string | bigint | null | undefined>): number {
  return values.reduce<Decimal>((acc, v) => acc.plus(new Decimal(String(v ?? 0))), new Decimal(0)).toNumber();
}

/** Returns a percentage with one decimal place, or null when the base is zero. */
export function percentOf(part: number, whole: number): number | null {
  if (!whole) return null;
  return new Decimal(part).div(whole).mul(100).toDecimalPlaces(1).toNumber();
}

export function percentChange(current: number, previous: number): number | null {
  if (!previous) return null;
  return new Decimal(current).minus(previous).div(Math.abs(previous)).mul(100).toDecimalPlaces(1).toNumber();
}

export type FinanceSummary = {
  incomeMinor: number;
  expenseMinor: number;
  netMinor: number;
  savingsRate: number | null;
};

export function summarize(rows: Array<{ type: string; amountMinor: number }>): FinanceSummary {
  const income = sumMinor(rows.filter((r) => r.type === "income").map((r) => r.amountMinor));
  const expense = sumMinor(rows.filter((r) => r.type === "expense").map((r) => r.amountMinor));
  const net = new Decimal(income).minus(expense).toNumber();
  return {
    incomeMinor: income,
    expenseMinor: expense,
    netMinor: net,
    savingsRate: income > 0 ? percentOf(net, income) : null,
  };
}

/** Splits an amount into n parts that sum exactly to the original (remainder spread to the first parts). */
export function splitMinor(total: number, parts: number): number[] {
  if (!Number.isInteger(parts) || parts < 1) return [total];
  const base = Math.floor(total / parts);
  const remainder = total - base * parts;
  return Array.from({ length: parts }, (_, i) => base + (i < remainder ? 1 : 0));
}
