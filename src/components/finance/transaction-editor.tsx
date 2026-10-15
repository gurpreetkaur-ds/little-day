"use client";

import { Calculator } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { createTransactionAction, updateTransactionAction } from "@/app/actions/finance";
import { useAppData } from "@/components/app/app-data";
import { ResponsiveDialog } from "@/components/app/dialogs";
import { Field, NativeSelect } from "@/components/app/primitives";
import { EmojiPicker, StickerPicker } from "@/components/stickers/pickers";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import type { Recurrence, StickerPlacement } from "@/db/schema";
import { evaluate } from "@/lib/calculator";
import { parseAmount, SUPPORTED_CURRENCIES } from "@/lib/money";
import { cn } from "@/lib/utils";
import { PAYMENT_METHODS } from "@/lib/validation";

export type TxDraft = {
  id?: string;
  type: "income" | "expense";
  title: string;
  amount: string;
  currency: string;
  occurredOn: string;
  categoryId: string;
  accountId: string;
  paymentMethod: string;
  notes: string;
  icon: string | null;
  stickers: StickerPlacement[];
  isRecurring: boolean;
  recurrence: Recurrence | null;
};

export function emptyTxDraft(p: Partial<TxDraft> & { currency: string; occurredOn: string }): TxDraft {
  return {
    type: "expense",
    title: "",
    amount: "",
    categoryId: "",
    accountId: "",
    paymentMethod: "card",
    notes: "",
    icon: null,
    stickers: [],
    isRecurring: false,
    recurrence: null,
    ...p,
  };
}

export function TransactionEditor({ open, onOpenChange, initial }: { open: boolean; onOpenChange: (o: boolean) => void; initial: TxDraft }) {
  const { categories, accounts } = useAppData();
  const [d, setD] = useState<TxDraft>(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const set = <K extends keyof TxDraft>(k: K, v: TxDraft[K]) => setD((x) => ({ ...x, [k]: v }));
  const finCats = categories.filter((c) => c.kind === "finance");
  const amountCheck = d.amount ? parseAmount(d.amount, d.currency) : null;

  /** Lets people type "12.50 + 4" right in the amount field. */
  function applyMath() {
    if (!/[+\-*/×÷%()]/.test(d.amount.replace(/^-/, ""))) return;
    const r = evaluate(d.amount);
    if (r.ok && !r.value.startsWith("-")) set("amount", r.value);
  }

  function save(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    start(async () => {
      const payload = {
        type: d.type,
        title: d.title,
        amount: d.amount,
        currency: d.currency,
        occurredOn: d.occurredOn,
        categoryId: d.categoryId || null,
        accountId: d.accountId || null,
        paymentMethod: (d.paymentMethod || null) as keyof typeof PAYMENT_METHODS | null,
        notes: d.notes,
        icon: d.icon,
        stickers: d.stickers,
        isRecurring: d.isRecurring,
        recurrence: d.isRecurring ? (d.recurrence ?? { freq: "monthly", interval: 1 }) : null,
      };
      if (d.id) {
        const r = await updateTransactionAction(d.id, payload);
        if (!r.ok) return setError(r.error);
        toast.success("Transaction updated");
      } else {
        const r = await createTransactionAction(payload);
        if (!r.ok) return setError(r.error);
        toast.success(d.type === "income" ? "Income added 🌱" : "Expense added");
        if (r.data.warning) toast.warning(r.data.warning, { duration: 7000 });
      }
      onOpenChange(false);
    });
  }

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={onOpenChange}
      title={d.id ? "Edit transaction" : d.type === "income" ? "Add income" : "Add expense"}
      description="Saved transactions are separate from your calculator history."
    >
      <form onSubmit={save} className="grid gap-4">
        <div className="grid grid-cols-2 rounded-xl bg-muted p-1" role="radiogroup" aria-label="Type">
          {(["expense", "income"] as const).map((t) => (
            <button
              key={t}
              type="button"
              role="radio"
              aria-checked={d.type === t}
              onClick={() => set("type", t)}
              className={cn("rounded-lg py-2 text-sm font-medium", d.type === t ? "bg-background shadow-sm" : "text-muted-foreground")}
            >
              {t === "expense" ? "Expense" : "Income"}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-[1fr_auto] gap-3">
          <Field
            label="Amount"
            htmlFor="tx-amount"
            error={amountCheck && !amountCheck.ok && !/[+*/×÷%()]/.test(d.amount) ? amountCheck.error : null}
            hint="You can type a sum like 12.50 + 4"
          >
            <div className="relative">
              <Input
                id="tx-amount"
                inputMode="decimal"
                autoFocus={!d.amount}
                value={d.amount}
                onChange={(e) => set("amount", e.target.value)}
                onBlur={applyMath}
                placeholder="0.00"
                className="tabular pr-9 text-lg font-semibold"
                required
              />
              <button type="button" onClick={applyMath} className="absolute top-1/2 right-2 -translate-y-1/2 text-muted-foreground" aria-label="Calculate amount">
                <Calculator className="size-4" />
              </button>
            </div>
          </Field>
          <Field label="Currency" htmlFor="tx-cur">
            <NativeSelect id="tx-cur" value={d.currency} onChange={(e) => set("currency", e.target.value)} className="w-24">
              {[...new Set([d.currency, ...SUPPORTED_CURRENCIES])].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </NativeSelect>
          </Field>
        </div>

        <Field label="Title" htmlFor="tx-title" error={error}>
          <Input id="tx-title" value={d.title} onChange={(e) => set("title", e.target.value)} maxLength={120} placeholder={d.type === "income" ? "e.g. Salary" : "e.g. Groceries"} required />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Date" htmlFor="tx-date">
            <Input id="tx-date" type="date" value={d.occurredOn} onChange={(e) => set("occurredOn", e.target.value)} required />
          </Field>
          <Field label="Category" htmlFor="tx-cat">
            <NativeSelect id="tx-cat" value={d.categoryId} onChange={(e) => set("categoryId", e.target.value)}>
              <option value="">Uncategorised</option>
              {finCats.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.icon} {c.name}
                </option>
              ))}
            </NativeSelect>
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Payment method" htmlFor="tx-pm">
            <NativeSelect id="tx-pm" value={d.paymentMethod} onChange={(e) => set("paymentMethod", e.target.value)}>
              <option value="">—</option>
              {Object.entries(PAYMENT_METHODS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </NativeSelect>
          </Field>
          <Field label="Account" htmlFor="tx-acct">
            <NativeSelect id="tx-acct" value={d.accountId} onChange={(e) => set("accountId", e.target.value)}>
              <option value="">None</option>
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </NativeSelect>
          </Field>
        </div>

        <div className="grid gap-2 rounded-xl border p-3">
          <label className="flex items-center justify-between">
            <span className="text-sm font-medium">{d.type === "income" ? "Recurring income" : "Recurring bill / subscription"}</span>
            <Switch checked={d.isRecurring} onCheckedChange={(v) => set("isRecurring", v)} />
          </label>
          {d.isRecurring && (
            <NativeSelect
              aria-label="How often"
              value={d.recurrence ? `${d.recurrence.freq}:${d.recurrence.interval}` : "monthly:1"}
              onChange={(e) => {
                const [freq, interval] = e.target.value.split(":");
                set("recurrence", { freq: freq as Recurrence["freq"], interval: Number(interval) });
              }}
            >
              <option value="weekly:1">Weekly</option>
              <option value="weekly:2">Every 2 weeks</option>
              <option value="monthly:1">Monthly</option>
              <option value="monthly:3">Every 3 months</option>
              <option value="yearly:1">Yearly</option>
            </NativeSelect>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Icon">
            <EmojiPicker value={d.icon} onChange={(v) => set("icon", v)} />
          </Field>
          <Field label="Notes" htmlFor="tx-notes">
            <Textarea id="tx-notes" value={d.notes} onChange={(e) => set("notes", e.target.value)} className="min-h-10" maxLength={1000} />
          </Field>
        </div>

        <Field label="Stickers">
          <StickerPicker value={d.stickers} onChange={(v) => set("stickers", v)} max={2} />
        </Field>

        <div className="sticky bottom-0 -mx-5 flex gap-2 border-t bg-popover/95 px-5 pt-3 pb-1 backdrop-blur">
          <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" disabled={pending} className="flex-1">
            {pending ? "Saving…" : "Save"}
          </Button>
        </div>
      </form>
    </ResponsiveDialog>
  );
}
