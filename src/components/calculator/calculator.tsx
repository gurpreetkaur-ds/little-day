"use client";

import { Copy, Delete, History, Trash2 } from "lucide-react";
import Decimal from "decimal.js";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { clearCalcHistoryAction, listCalcHistoryAction, saveCalcAction } from "@/app/actions/selfcare";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { evaluate } from "@/lib/calculator";
import { cn } from "@/lib/utils";

type Key = { label: string; insert?: string; action?: "clear" | "back" | "sign" | "equals"; kind?: "op" | "fn" | "eq" | "util"; aria?: string };

const BASIC: Key[] = [
  { label: "C", action: "clear", kind: "util", aria: "Clear" },
  { label: "( )", insert: "()", kind: "util", aria: "Parentheses" },
  { label: "%", insert: "%", kind: "util", aria: "Percent" },
  { label: "÷", insert: "÷", kind: "op", aria: "Divide" },
  { label: "7", insert: "7" }, { label: "8", insert: "8" }, { label: "9", insert: "9" },
  { label: "×", insert: "×", kind: "op", aria: "Multiply" },
  { label: "4", insert: "4" }, { label: "5", insert: "5" }, { label: "6", insert: "6" },
  { label: "−", insert: "−", kind: "op", aria: "Minus" },
  { label: "1", insert: "1" }, { label: "2", insert: "2" }, { label: "3", insert: "3" },
  { label: "+", insert: "+", kind: "op", aria: "Plus" },
  { label: "±", action: "sign", kind: "util", aria: "Change sign" },
  { label: "0", insert: "0" },
  { label: ".", insert: ".", aria: "Decimal point" },
  { label: "=", action: "equals", kind: "eq", aria: "Equals" },
];

const SCI: Key[] = [
  { label: "sin", insert: "sin(", kind: "fn" }, { label: "cos", insert: "cos(", kind: "fn" }, { label: "tan", insert: "tan(", kind: "fn" },
  { label: "√", insert: "sqrt(", kind: "fn", aria: "Square root" }, { label: "xʸ", insert: "^", kind: "fn", aria: "Power" },
  { label: "log", insert: "log(", kind: "fn" }, { label: "ln", insert: "ln(", kind: "fn" }, { label: "π", insert: "π", kind: "fn", aria: "Pi" },
  { label: "e", insert: "e", kind: "fn" }, { label: "|x|", insert: "abs(", kind: "fn", aria: "Absolute value" },
];

type HistoryItem = { expression: string; result: string };

export function CalculatorPanel({
  compact = false,
  onUseAmount,
}: {
  compact?: boolean;
  onUseAmount?: (type: "expense" | "income", amount: string) => void;
}) {
  const [expr, setExpr] = useState("");
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sci, setSci] = useState(false);
  const [angle, setAngle] = useState<"deg" | "rad">("deg");
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const preview = useMemo(() => {
    if (!expr || result !== null) return null;
    const r = evaluate(expr, { angle });
    return r.ok && r.value !== expr ? r.value : null;
  }, [expr, angle, result]);

  useEffect(() => {
    listCalcHistoryAction().then((r) => r.ok && setHistory(r.data.map((h) => ({ expression: h.expression, result: h.result }))));
  }, []);

  const insert = useCallback(
    (s: string) => {
      setError(null);
      if (s === "()") {
        const open = (expr.match(/\(/g) ?? []).length - (expr.match(/\)/g) ?? []).length;
        const last = expr.slice(-1);
        s = open > 0 && /[\d)%πe.]/.test(last) ? ")" : "(";
      }
      if (result !== null) {
        // Continue from the previous result when an operator is pressed, otherwise start fresh.
        setExpr(/^[+\-−×÷*/^%]/.test(s) ? result + s : s);
        setResult(null);
        return;
      }
      setExpr((e) => (e + s).slice(0, 300));
    },
    [expr, result],
  );

  const equals = useCallback(() => {
    if (!expr) return;
    const r = evaluate(expr, { angle });
    if (!r.ok) {
      setError(r.error);
      return;
    }
    setResult(r.value);
    setHistory((h) => [{ expression: expr, result: r.value }, ...h].slice(0, 25));
    void saveCalcAction(expr);
  }, [expr, angle]);

  const press = useCallback(
    (k: Key) => {
      if (k.action === "clear") {
        setExpr("");
        setResult(null);
        setError(null);
      } else if (k.action === "back") {
        setResult(null);
        setExpr((e) => e.slice(0, -1));
      } else if (k.action === "sign") {
        const base = result ?? expr;
        setResult(null);
        if (/^-?\d*\.?\d+$/.test(base)) setExpr(base.startsWith("-") ? base.slice(1) : `-${base}`);
        else if (/^-\(.*\)$/.test(base)) setExpr(base.slice(2, -1));
        else if (base) setExpr(`-(${base})`);
      } else if (k.action === "equals") equals();
      else if (k.insert) insert(k.insert);
    },
    [equals, expr, insert, result],
  );

  // Desktop keyboard support (only when focus is inside the calculator or nothing is focused).
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const inside = rootRef.current?.contains(target ?? null);
      const typing = target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName);
      if ((!inside && target !== document.body) || typing || e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key;
      if (/^[0-9.]$/.test(k) || "+-*/()^%".includes(k)) {
        e.preventDefault();
        insert(k === "*" ? "×" : k === "/" ? "÷" : k === "-" ? "−" : k);
      } else if (k === "Enter" || k === "=") {
        e.preventDefault();
        equals();
      } else if (k === "Backspace") {
        e.preventDefault();
        press({ label: "⌫", action: "back" });
      } else if (k === "Escape") {
        press({ label: "C", action: "clear" });
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [equals, insert, press]);

  const shown = result ?? preview;
  const numeric = result && /^\d+(\.\d+)?$/.test(result) ? result : null;

  return (
    <div ref={rootRef} className="grid gap-3" tabIndex={-1} aria-label="Calculator">
      <div className="rounded-2xl bg-muted/60 p-4 text-right">
        <div className="min-h-6 overflow-x-auto font-mono text-sm break-all text-muted-foreground" aria-label="Expression">
          {expr || "0"}
        </div>
        <output className={cn("tabular block truncate font-semibold tracking-tight", compact ? "text-3xl" : "text-4xl", result === null && "text-foreground/60")} aria-live="polite">
          {error ? <span className="text-base font-medium text-destructive">{error}</span> : (shown ?? (expr ? "" : "0"))}
        </output>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <Button type="button" variant="ghost" size="sm" onClick={() => setSci((s) => !s)} aria-pressed={sci}>
          {sci ? "Basic" : "Scientific"}
        </Button>
        {sci && (
          <Button type="button" variant="ghost" size="sm" onClick={() => setAngle((a) => (a === "deg" ? "rad" : "deg"))} aria-label={`Angle unit: ${angle}`}>
            {angle.toUpperCase()}
          </Button>
        )}
        <Button type="button" variant="ghost" size="sm" onClick={() => press({ label: "⌫", action: "back" })} aria-label="Delete last digit">
          <Delete />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={!shown}
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(shown ?? "");
              toast.success("Copied");
            } catch {
              toast.error("Couldn't copy on this browser");
            }
          }}
          aria-label="Copy result"
        >
          <Copy />
        </Button>
        <Button type="button" variant="ghost" size="sm" className="ml-auto" onClick={() => setShowHistory((s) => !s)} aria-pressed={showHistory}>
          <History /> History
        </Button>
      </div>

      {sci && (
        <div className="grid grid-cols-5 gap-1.5">
          {SCI.map((k) => (
            <button key={k.label} type="button" onClick={() => press(k)} aria-label={k.aria ?? k.label} className="h-10 rounded-xl bg-secondary text-sm font-medium transition active:scale-95">
              {k.label}
            </button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-4 gap-2">
        {BASIC.map((k) => (
          <button
            key={k.label}
            type="button"
            onClick={() => press(k)}
            aria-label={k.aria ?? k.label}
            className={cn(
              "rounded-2xl text-xl font-medium transition select-none active:scale-95",
              compact ? "h-12" : "h-14 sm:h-16",
              k.kind === "op" && "bg-accent text-accent-foreground",
              k.kind === "eq" && "bg-primary text-primary-foreground",
              k.kind === "util" && "bg-secondary text-muted-foreground",
              !k.kind && "border bg-card shadow-soft",
            )}
          >
            {k.label}
          </button>
        ))}
      </div>

      {onUseAmount && numeric && Number(numeric) > 0 && (
        <div className="grid grid-cols-2 gap-2 rounded-2xl border border-dashed p-2">
          <Button type="button" variant="secondary" onClick={() => onUseAmount("expense", numeric)}>
            Use as expense
          </Button>
          <Button type="button" variant="secondary" onClick={() => onUseAmount("income", numeric)}>
            Use as income
          </Button>
        </div>
      )}

      {showHistory && (
        <div className="rounded-2xl border p-3">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-sm font-medium">Calculator history</p>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={async () => {
                setHistory([]);
                await clearCalcHistoryAction();
              }}
              disabled={history.length === 0}
            >
              <Trash2 /> Clear
            </Button>
          </div>
          <p className="mb-2 text-xs text-muted-foreground">Just calculations — not saved as transactions.</p>
          {history.length === 0 ? (
            <p className="py-3 text-center text-sm text-muted-foreground">No calculations yet</p>
          ) : (
            <ul className="grid max-h-56 gap-1 overflow-y-auto">
              {history.map((h, i) => (
                <li key={i}>
                  <button
                    type="button"
                    className="flex w-full items-center justify-between gap-3 rounded-lg px-2 py-1.5 text-left hover:bg-muted"
                    onClick={() => {
                      setExpr(h.result);
                      setResult(null);
                    }}
                  >
                    <span className="truncate font-mono text-xs text-muted-foreground">{h.expression}</span>
                    <span className="tabular font-medium">{h.result}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

/** Finance helpers: discount, percent-of, and even split — all exact decimal math. */
export function FinanceTools({ onUse }: { onUse?: (amount: string) => void }) {
  const [price, setPrice] = useState("");
  const [pct, setPct] = useState("");
  const [total, setTotal] = useState("");
  const [people, setPeople] = useState("2");
  const discount = price && pct ? evaluate(`${price} - ${pct}%`) : null;
  const pctOf = price && pct ? evaluate(`${price} × ${pct}%`) : null;
  const split = total && Number(people) >= 1 ? evaluate(`${total} ÷ ${Math.floor(Number(people))}`) : null;
  const money = (v: string) => {
    try {
      return new Decimal(v).toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toFixed(2);
    } catch {
      return v;
    }
  };

  return (
    <div className="grid gap-4">
      <div className="grid gap-2">
        <p className="text-sm font-medium">Discount & percentages</p>
        <div className="grid grid-cols-2 gap-2">
          <Input inputMode="decimal" placeholder="Price" aria-label="Price" value={price} onChange={(e) => setPrice(e.target.value)} />
          <Input inputMode="decimal" placeholder="Percent" aria-label="Percent" value={pct} onChange={(e) => setPct(e.target.value)} />
        </div>
        {discount?.ok && pctOf?.ok && (
          <div className="grid gap-1 rounded-xl bg-muted/60 p-3 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">After {pct}% off</span>
              <button type="button" className="tabular font-semibold" onClick={() => onUse?.(money(discount.value))}>
                {money(discount.value)}
              </button>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">{pct}% of {price}</span>
              <span className="tabular font-semibold">{money(pctOf.value)}</span>
            </div>
          </div>
        )}
      </div>
      <div className="grid gap-2">
        <p className="text-sm font-medium">Split a bill</p>
        <div className="grid grid-cols-2 gap-2">
          <Input inputMode="decimal" placeholder="Total" aria-label="Total" value={total} onChange={(e) => setTotal(e.target.value)} />
          <Input inputMode="numeric" placeholder="People" aria-label="People" value={people} onChange={(e) => setPeople(e.target.value.replace(/\D/g, ""))} />
        </div>
        {split?.ok && (
          <div className="flex justify-between rounded-xl bg-muted/60 p-3 text-sm">
            <span className="text-muted-foreground">Each person pays about</span>
            <button type="button" className="tabular font-semibold" onClick={() => onUse?.(money(split.value))}>
              {money(split.value)}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
