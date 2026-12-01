"use client";

import { AlertTriangle, CalendarRange, ChevronLeft, ChevronRight, Download, Info, MoreHorizontal, Pencil, Plus, Repeat, Search, Trash2 } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Fragment, useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import {
  archiveAccountAction,
  deleteSavingsGoalAction,
  deleteTransactionAction,
  setBudgetAction,
  upsertAccountAction,
  upsertSavingsGoalAction,
} from "@/app/actions/finance";
import { useAppData } from "@/components/app/app-data";
import { ResponsiveDialog, useConfirm } from "@/components/app/dialogs";
import { Bar, EmptyState, Field, NativeSelect, Panel, PanelTitle, StatTile } from "@/components/app/primitives";
import { useQuickAdd } from "@/components/app/quick-add";
import { CashflowChart, CategoryBars } from "@/components/charts/charts";
import { StickerLayer } from "@/components/stickers/sticker-layer";
import { EmojiPicker } from "@/components/stickers/pickers";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import type { StickerPlacement, Recurrence } from "@/db/schema";
import { formatDateLabel, relativeDayLabel, shiftMonth } from "@/lib/dates";
import { formatMoney, minorToDecimalString, SUPPORTED_CURRENCIES } from "@/lib/money";
import { cn } from "@/lib/utils";
import { PAYMENT_METHODS } from "@/lib/validation";

type Overview = {
  month: string;
  currency: string;
  incomeMinor: number;
  expenseMinor: number;
  netMinor: number;
  savingsRate: number | null;
  expenseChange: number | null;
  incomeChange: number | null;
  byCategory: Array<{ categoryId: string | null; name: string; icon: string | null; color: string; amountMinor: number; share: number }>;
  incomeByCategory: Array<{ categoryId: string | null; name: string; icon: string | null; color: string; amountMinor: number; count: number; share: number }>;
  overallBudget: { id: string; limitMinor: number; remainingMinor: number; utilization: number } | null;
  budgetStatus: Array<{ id: string; categoryId: string | null; name: string; icon: string | null; limitMinor: number; spentMinor: number; utilization: number }>;
  otherCurrencies: Array<{ currency: string; count: number }>;
  previous: { netMinor: number };
  carriedInMinor: number;
  closingMinor: number;
  transactionCount: number;
};

export type ClientTx = {
  id: string;
  type: string;
  title: string;
  amountMinor: number;
  currency: string;
  occurredOn: string;
  categoryId: string | null;
  accountId: string | null;
  paymentMethod: string | null;
  notes: string | null;
  icon: string | null;
  stickers: StickerPlacement[];
  isRecurring: boolean;
  recurrence: Recurrence | null;
};

type Props = {
  overview: Overview;
  trend: Array<{ month: string; incomeMinor: number; expenseMinor: number; netMinor: number }>;
  transactions: ClientTx[];
  hasMore: boolean;
  page: number;
  filters: { q: string; type: string; cat: string };
  accounts: Array<{ id: string; name: string; type: string; currency: string; balanceMinor: number; openingBalanceMinor: number }>;
  goals: Array<{ id: string; name: string; icon: string | null; targetMinor: number; savedMinor: number; currency: string }>;
  prefill: { type: "income" | "expense"; amount: string } | null;
  history: HistoryMonth[];
  currentMonth: string;
};

type HistoryMonth = {
  month: string;
  incomeMinor: number;
  expenseMinor: number;
  netMinor: number;
  incomeCount: number;
  expenseCount: number;
  topIncome: { name: string; icon: string | null; amountMinor: number } | null;
};

export function FinanceBoard(p: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const qa = useQuickAdd();
  const { categories, today } = useAppData();
  const { confirm, dialog } = useConfirm();
  const [, start] = useTransition();
  const [q, setQ] = useState(p.filters.q);
  const [budgetOpen, setBudgetOpen] = useState(false);
  const [acctOpen, setAcctOpen] = useState<null | Partial<Props["accounts"][number]>>(null);
  const [goalOpen, setGoalOpen] = useState<null | Partial<Props["goals"][number]>>(null);
  const prefilled = useRef(false);
  const ov = p.overview;
  const cur = ov.currency;
  const catById = new Map(categories.map((c) => [c.id, c]));

  // Calculator → "Use as expense/income" lands here with ?new=…&amount=…
  useEffect(() => {
    if (p.prefill && !prefilled.current) {
      prefilled.current = true;
      qa.openTransaction({ type: p.prefill.type, amount: p.prefill.amount });
      const sp = new URLSearchParams(params.toString());
      sp.delete("new");
      sp.delete("amount");
      router.replace(`${pathname}?${sp.toString()}`, { scroll: false });
    }
  }, [p.prefill, qa, params, pathname, router]);

  const setParam = (k: string, v: string) => {
    const sp = new URLSearchParams(params.toString());
    if (v) sp.set(k, v);
    else sp.delete(k);
    sp.delete("page");
    router.replace(`${pathname}?${sp.toString()}`, { scroll: false });
  };

  const incomeCount = ov.incomeByCategory.reduce((n, c) => n + c.count, 0);
  const warnings = [
    ...(ov.overallBudget && ov.overallBudget.utilization >= 80 ? [{ name: "Monthly budget", u: ov.overallBudget.utilization }] : []),
    ...ov.budgetStatus.filter((b) => b.utilization >= 80).map((b) => ({ name: `${b.icon ?? ""} ${b.name}`, u: b.utilization })),
  ];

  const editTx = (t: ClientTx) =>
    qa.openTransaction({
      id: t.id,
      type: t.type as "expense",
      title: t.title,
      amount: minorToDecimalString(t.amountMinor, t.currency),
      currency: t.currency,
      occurredOn: t.occurredOn,
      categoryId: t.categoryId ?? "",
      accountId: t.accountId ?? "",
      paymentMethod: t.paymentMethod ?? "",
      notes: t.notes ?? "",
      icon: t.icon,
      stickers: t.stickers,
      isRecurring: t.isRecurring,
      recurrence: t.recurrence,
    });

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center">
          <Button variant="ghost" size="icon" aria-label="Previous month" onClick={() => setParam("month", shiftMonth(ov.month, -1))}>
            <ChevronLeft />
          </Button>
          <Button variant="ghost" size="icon" aria-label="Next month" onClick={() => setParam("month", shiftMonth(ov.month, 1))}>
            <ChevronRight />
          </Button>
        </div>
        <h2 className="text-lg font-semibold">{formatDateLabel(`${ov.month}-01`, { month: "long", year: "numeric" })}</h2>
        <div className="flex-1">
          <MonthJump month={ov.month} currentMonth={p.currentMonth} onPick={(m) => setParam("month", m)} />
        </div>
        <Button variant="secondary" onClick={() => qa.openTransaction({ type: "income" })}>
          <Plus /> Income
        </Button>
        <Button onClick={() => qa.openTransaction({ type: "expense" })}>
          <Plus /> Expense
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label={ov.carriedInMinor > 0 ? "Income + carried over" : "Income"}
          value={formatMoney(ov.incomeMinor + Math.max(0, ov.carriedInMinor), cur)}
          hint={
            ov.carriedInMinor > 0
              ? `${formatMoney(ov.incomeMinor, cur)} earned + ${formatMoney(ov.carriedInMinor, cur)} from ${monthName(shiftMonth(ov.month, -1))}`
              : ov.incomeChange !== null
                ? `${ov.incomeChange > 0 ? "+" : ""}${ov.incomeChange}% vs last month`
                : "—"
          }
        />
        <StatTile label="Expenses" value={formatMoney(ov.expenseMinor, cur)} hint={ov.expenseChange !== null ? `${ov.expenseChange > 0 ? "+" : ""}${ov.expenseChange}% vs last month` : "—"} />
        <StatTile
          label="Net cash flow"
          value={formatMoney(ov.closingMinor, cur, { signDisplay: "exceptZero" })}
          hint={`This month ${formatMoney(ov.netMinor, cur, { signDisplay: "exceptZero" })}${ov.carriedInMinor ? ` · ${formatMoney(ov.carriedInMinor, cur, { signDisplay: "exceptZero" })} carried over` : ""}`}
        />
        <StatTile
          label="Budget left"
          value={ov.overallBudget ? formatMoney(ov.overallBudget.remainingMinor, cur) : "—"}
          hint={ov.overallBudget ? `${ov.overallBudget.utilization}% used` : <button className="text-primary" onClick={() => setBudgetOpen(true)}>Set a monthly budget</button>}
        />
      </div>

      <Panel>
        <PanelTitle>Month at a glance</PanelTitle>
        <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
          <div>
            <dt className="text-xs text-muted-foreground">Carried over from {monthName(shiftMonth(ov.month, -1))}</dt>
            <dd className={cn("tabular font-semibold", ov.carriedInMinor < 0 && "text-destructive")}>{formatMoney(ov.carriedInMinor, cur, { signDisplay: "exceptZero" })}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">+ Income</dt>
            <dd className="tabular font-semibold text-success">{formatMoney(ov.incomeMinor, cur)}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">− Expenses</dt>
            <dd className="tabular font-semibold">{formatMoney(ov.expenseMinor, cur)}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">= Rolls into {monthName(shiftMonth(ov.month, 1))}</dt>
            <dd className={cn("tabular font-semibold", ov.closingMinor < 0 ? "text-destructive" : "text-success")}>{formatMoney(ov.closingMinor, cur, { signDisplay: "exceptZero" })}</dd>
          </div>
        </dl>
        <p className="mt-3 text-xs text-muted-foreground">
          {ov.previous.netMinor > 0
            ? `You saved ${formatMoney(ov.previous.netMinor, cur)} in ${monthName(shiftMonth(ov.month, -1))}. `
            : ov.previous.netMinor < 0
              ? `You spent ${formatMoney(-ov.previous.netMinor, cur)} more than you earned in ${monthName(shiftMonth(ov.month, -1))}. `
              : ""}
          {ov.savingsRate !== null ? `This month you're keeping ${ov.savingsRate}% of your income.` : "Whatever you don't spend carries into next month automatically."}
        </p>
      </Panel>

      {warnings.length > 0 && (
        <div className="flex gap-3 rounded-2xl border border-warning/40 bg-warning/10 p-4 text-sm" role="status">
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
          <div>
            <p className="font-medium">Budget check-in</p>
            <p className="text-muted-foreground">
              {warnings.map((w) => `${w.name.trim()} at ${w.u}%`).join(" · ")}. No judgement — just a heads up.
            </p>
          </div>
        </div>
      )}
      {ov.otherCurrencies.length > 0 && (
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <Info className="size-3.5" /> Totals are in {cur}. {ov.otherCurrencies.map((o) => `${o.count} ${o.currency}`).join(", ")} transaction(s) this month are listed but not converted.
        </p>
      )}

      <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr]">
        <Panel>
          <PanelTitle>Monthly trend</PanelTitle>
          <CashflowChart data={p.trend} currency={cur} />
        </Panel>
        <Panel>
          <PanelTitle action={<Button variant="ghost" size="sm" onClick={() => setBudgetOpen(true)}>Budgets</Button>}>Spending by category</PanelTitle>
          {ov.byCategory.length === 0 ? (
            <EmptyState sticker="coin" title="No spending yet this month" className="py-6" />
          ) : (
            <CategoryBars items={ov.byCategory} currency={cur} />
          )}
          {ov.budgetStatus.length > 0 && (
            <div className="mt-5 grid gap-3 border-t pt-4">
              <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Category budgets</p>
              {ov.budgetStatus.map((b) => (
                <div key={b.id} className="grid gap-1">
                  <div className="flex justify-between text-sm">
                    <span>{b.icon} {b.name}</span>
                    <span className="tabular text-muted-foreground">
                      {formatMoney(b.spentMinor, cur)} / {formatMoney(b.limitMinor, cur)}
                    </span>
                  </div>
                  <Bar value={b.utilization} label={`${b.name} budget ${b.utilization}% used`} tone={b.utilization >= 100 ? "over" : b.utilization >= 80 ? "warn" : "ok"} />
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[1fr_1.3fr]">
        <Panel>
          <PanelTitle
            action={
              ov.incomeByCategory.length > 0 && (
                <Button variant="ghost" size="sm" onClick={() => setParam("type", p.filters.type === "income" ? "" : "income")} aria-pressed={p.filters.type === "income"}>
                  {p.filters.type === "income" ? "Show all" : "List income"}
                </Button>
              )
            }
          >
            Income in {monthName(ov.month)}
          </PanelTitle>
          {ov.incomeByCategory.length === 0 ? (
            <EmptyState
              sticker="leaf"
              title={`No income logged for ${monthName(ov.month)}`}
              className="py-6"
              action={<Button size="sm" variant="secondary" onClick={() => qa.openTransaction({ type: "income" })}>Add income</Button>}
            />
          ) : (
            <>
              <p className="mb-3 text-sm text-muted-foreground">
                <span className="tabular text-2xl font-semibold text-success">{formatMoney(ov.incomeMinor, cur)}</span> from {incomeCount}{" "}
                {incomeCount === 1 ? "payment" : "payments"}
              </p>
              <CategoryBars items={ov.incomeByCategory} currency={cur} tone="income" />
            </>
          )}
        </Panel>
        <IncomeHistory
          history={p.history}
          month={ov.month}
          currency={cur}
          onPick={(m, type) => {
            const sp = new URLSearchParams(params.toString());
            sp.set("month", m);
            if (type) sp.set("type", type);
            else sp.delete("type");
            sp.delete("page");
            router.replace(`${pathname}?${sp.toString()}`, { scroll: false });
          }}
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr]">
        <Panel id="transactions">
          <PanelTitle
            action={
              <a href={`/api/finance/export?month=${ov.month}`} className="inline-flex items-center gap-1 text-sm font-medium text-primary" download>
                <Download className="size-4" /> CSV
              </a>
            }
          >
            Transactions{ov.transactionCount > 0 && <span className="ml-1.5 text-sm font-normal text-muted-foreground">· {ov.transactionCount} in {monthName(ov.month)}</span>}
          </PanelTitle>
          <form
            role="search"
            className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-[1fr_auto_auto]"
            onSubmit={(e) => {
              e.preventDefault();
              setParam("q", q.trim());
            }}
          >
            <div className="relative col-span-2 sm:col-span-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} onBlur={() => q !== p.filters.q && setParam("q", q.trim())} placeholder="Search" aria-label="Search transactions" className="pl-9" />
            </div>
            <NativeSelect aria-label="Type" value={p.filters.type} onChange={(e) => setParam("type", e.target.value)}>
              <option value="">All types</option>
              <option value="expense">Expenses</option>
              <option value="income">Income</option>
            </NativeSelect>
            <NativeSelect aria-label="Category" value={p.filters.cat} onChange={(e) => setParam("cat", e.target.value)}>
              <option value="">All categories</option>
              {categories.filter((c) => c.kind === "finance").map((c) => (
                <option key={c.id} value={c.id}>{c.icon} {c.name}</option>
              ))}
            </NativeSelect>
          </form>
          {p.transactions.length === 0 ? (
            <EmptyState sticker="coin" title={p.filters.q || p.filters.type || p.filters.cat ? "No matching transactions" : "No transactions this month"} action={<Button size="sm" variant="secondary" onClick={() => qa.openTransaction()}>Add one</Button>} />
          ) : (
            <ul className="-mx-2 grid">
              {p.transactions.map((t, i) => {
                const c = t.categoryId ? catById.get(t.categoryId) : null;
                const dayHeader = i === 0 || p.transactions[i - 1].occurredOn !== t.occurredOn;
                const dayNet = dayHeader
                  ? p.transactions
                      .filter((x) => x.occurredOn === t.occurredOn && x.currency === cur)
                      .reduce((n, x) => n + (x.type === "income" ? x.amountMinor : -x.amountMinor), 0)
                  : 0;
                return (
                  <Fragment key={t.id}>
                  {dayHeader && (
                    <li className="flex justify-between px-2 pt-3 pb-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase first:pt-0">
                      <span>{formatDateLabel(t.occurredOn, { weekday: "short", day: "numeric", month: "short" })}</span>
                      <span className="tabular">{formatMoney(dayNet, cur, { signDisplay: "exceptZero" })}</span>
                    </li>
                  )}
                  <li className="relative flex items-center gap-3 rounded-xl px-2 py-2.5 hover:bg-muted/50">
                    <StickerLayer stickers={t.stickers} />
                    <span data-tone={c?.color ?? "stone"} className="grid size-10 shrink-0 place-items-center rounded-xl bg-[var(--tone-soft)] text-lg" aria-hidden>
                      {t.icon ?? c?.icon ?? (t.type === "income" ? "🌱" : "🧾")}
                    </span>
                    <button className="min-w-0 flex-1 text-left" onClick={() => editTx(t)}>
                      <span className="flex items-center gap-1.5 truncate font-medium">
                        {t.title}
                        {t.isRecurring && <Repeat className="size-3.5 shrink-0 text-muted-foreground" aria-label="Recurring" />}
                      </span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {relativeDayLabel(t.occurredOn, today)} · {c?.name ?? "Uncategorised"}
                        {t.paymentMethod && ` · ${PAYMENT_METHODS[t.paymentMethod as keyof typeof PAYMENT_METHODS] ?? t.paymentMethod}`}
                      </span>
                    </button>
                    <span className={cn("tabular shrink-0 font-semibold", t.type === "income" ? "text-success" : "")}>
                      {t.type === "income" ? "+" : "−"}
                      {formatMoney(t.amountMinor, t.currency)}
                    </span>
                    <DropdownMenu>
                      <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label={`Actions for ${t.title}`} />}>
                        <MoreHorizontal />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => editTx(t)}><Pencil /> Edit</DropdownMenuItem>
                        <DropdownMenuItem
                          variant="destructive"
                          onClick={() =>
                            confirm({
                              title: "Delete this transaction?",
                              description: `“${t.title}” (${formatMoney(t.amountMinor, t.currency)}) will be removed.`,
                              onConfirm: async () => {
                                const r = await deleteTransactionAction(t.id);
                                if (!r.ok) toast.error(r.error);
                                else toast.success("Deleted");
                              },
                            })
                          }
                        >
                          <Trash2 /> Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </li>
                  </Fragment>
                );
              })}
            </ul>
          )}
          {(p.page > 1 || p.hasMore) && (
            <div className="mt-3 flex justify-between">
              {p.page > 1 ? <Link className="text-sm font-medium text-primary" href={`?${withParam(params, "page", String(p.page - 1))}`}>← Newer</Link> : <span />}
              {p.hasMore && <Link className="text-sm font-medium text-primary" href={`?${withParam(params, "page", String(p.page + 1))}`}>Older →</Link>}
            </div>
          )}
        </Panel>

        <div className="grid content-start gap-5">
          <Panel>
            <PanelTitle action={<Button variant="ghost" size="sm" onClick={() => setGoalOpen({ currency: cur })}><Plus /> Goal</Button>}>Savings goals</PanelTitle>
            {p.goals.length === 0 ? (
              <p className="text-sm text-muted-foreground">Saving for something lovely? Add a goal and watch it grow.</p>
            ) : (
              <ul className="grid gap-4">
                {p.goals.map((g) => {
                  const pct = Math.min(100, Math.round((g.savedMinor / g.targetMinor) * 1000) / 10);
                  return (
                    <li key={g.id}>
                      <button className="grid w-full gap-1.5 text-left" onClick={() => setGoalOpen(g)}>
                        <div className="flex justify-between text-sm">
                          <span className="font-medium">{g.icon ?? "🐷"} {g.name}</span>
                          <span className="tabular text-muted-foreground">{pct}%</span>
                        </div>
                        <Bar value={pct} label={`${g.name} ${pct}% saved`} />
                        <p className="tabular text-xs text-muted-foreground">
                          {formatMoney(g.savedMinor, g.currency)} of {formatMoney(g.targetMinor, g.currency)}
                        </p>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>

          <Panel>
            <PanelTitle action={<Button variant="ghost" size="sm" onClick={() => setAcctOpen({ currency: cur, type: "checking" })}><Plus /> Account</Button>}>Accounts</PanelTitle>
            <ul className="grid gap-2">
              {p.accounts.map((a) => (
                <li key={a.id}>
                  <button className="flex w-full items-center justify-between rounded-xl px-1 py-1.5 text-left hover:bg-muted/50" onClick={() => setAcctOpen(a)}>
                    <span className="text-sm">
                      <span className="font-medium">{a.name}</span> <span className="text-xs text-muted-foreground capitalize">· {a.type}</span>
                    </span>
                    <span className="tabular text-sm font-semibold">{formatMoney(a.balanceMinor, a.currency)}</span>
                  </button>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-muted-foreground">
              Balances are calculated from what you enter here — they are not live bank balances. Bank connections aren&apos;t supported, and {""}
              we never ask for banking passwords or card numbers.
            </p>
          </Panel>
        </div>
      </div>

      {budgetOpen && <BudgetDialog currency={cur} overview={ov} onClose={() => setBudgetOpen(false)} />}
      {acctOpen && <AccountDialog initial={acctOpen} onClose={() => setAcctOpen(null)} onArchive={(id) => start(async () => { const r = await archiveAccountAction(id); if (!r.ok) toast.error(r.error); setAcctOpen(null); })} />}
      {goalOpen && (
        <GoalDialog
          initial={goalOpen}
          onClose={() => setGoalOpen(null)}
          onDelete={(id) =>
            start(async () => {
              const r = await deleteSavingsGoalAction(id);
              if (!r.ok) toast.error(r.error);
              setGoalOpen(null);
            })
          }
        />
      )}
      {dialog}
    </div>
  );
}

/** Jump straight to any of the last 24 months (plus the one being viewed). */
function MonthJump({ month, currentMonth, onPick }: { month: string; currentMonth: string; onPick: (m: string) => void }) {
  const options = Array.from({ length: 24 }, (_, i) => shiftMonth(currentMonth, -i));
  if (!options.includes(month)) options.unshift(month);
  return (
    <label className="relative inline-flex items-center">
      <span className="sr-only">Jump to month</span>
      <CalendarRange className="pointer-events-none absolute left-2.5 z-10 size-4 text-muted-foreground" aria-hidden />
      <NativeSelect value={month} onChange={(e) => onPick(e.target.value)} className="h-8 w-auto pl-8 text-sm">
        {options.map((m) => (
          <option key={m} value={m}>
            {formatDateLabel(`${m}-01`, { month: "short", year: "numeric" })}
            {m === currentMonth ? " · this month" : ""}
          </option>
        ))}
      </NativeSelect>
    </label>
  );
}

/** Month-by-month income history: tap a month to open it, or its bar to list that month's income. */
function IncomeHistory({
  history,
  month,
  currency,
  onPick,
}: {
  history: HistoryMonth[];
  month: string;
  currency: string;
  onPick: (month: string, type?: "income") => void;
}) {
  const [showAll, setShowAll] = useState(false);
  const active = history.filter((h) => h.incomeCount + h.expenseCount > 0);
  const rows = showAll ? history : history.slice(0, 6);
  const maxIncome = Math.max(1, ...history.map((h) => h.incomeMinor));
  const yearIncome = history.reduce((n, h) => n + h.incomeMinor, 0);
  const incomeMonths = history.filter((h) => h.incomeCount > 0).length;
  const avgIncome = incomeMonths ? Math.round(yearIncome / incomeMonths) : 0;
  return (
    <Panel>
      <PanelTitle
        action={
          history.length > 6 && (
            <Button variant="ghost" size="sm" onClick={() => setShowAll(!showAll)}>
              {showAll ? "Show less" : `All ${history.length} months`}
            </Button>
          )
        }
      >
        Monthly history
      </PanelTitle>
      {active.length === 0 ? (
        <EmptyState sticker="book" title="Your money story starts here" className="py-6">
          Every month you log income or spending shows up in this timeline.
        </EmptyState>
      ) : (
        <>
          <dl className="mb-3 grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl bg-muted/50 p-3">
              <dt className="text-xs text-muted-foreground">Income, last {history.length} months</dt>
              <dd className="tabular font-semibold text-success">{formatMoney(yearIncome, currency)}</dd>
            </div>
            <div className="rounded-xl bg-muted/50 p-3">
              <dt className="text-xs text-muted-foreground">Average month with income</dt>
              <dd className="tabular font-semibold">{formatMoney(avgIncome, currency)}</dd>
            </div>
          </dl>
          <ul className="-mx-2 grid" aria-label="Income by month">
            {rows.map((h) => {
              const empty = h.incomeCount + h.expenseCount === 0;
              const label = formatDateLabel(`${h.month}-01`, { month: "long", year: "numeric" });
              return (
                <li
                  key={h.month}
                  className={cn("grid grid-cols-[3.5rem_1fr_auto] items-center gap-3 rounded-xl px-2 py-2", h.month === month ? "bg-accent/60" : "hover:bg-muted/50")}
                >
                  <button className="text-left text-sm font-medium" onClick={() => onPick(h.month)} aria-current={h.month === month ? "date" : undefined} aria-label={`Open ${label}`}>
                    {formatDateLabel(`${h.month}-01`, { month: "short" })}
                    <span className="block text-xs font-normal text-muted-foreground">{h.month.slice(0, 4)}</span>
                  </button>
                  <button
                    className="min-w-0 text-left"
                    onClick={() => onPick(h.month, h.incomeCount ? "income" : undefined)}
                    aria-label={`${label}: ${formatMoney(h.incomeMinor, currency)} income. ${h.incomeCount ? "List this income" : "Open month"}`}
                  >
                    <span className="block h-2 overflow-hidden rounded-full bg-muted" aria-hidden>
                      <span className="block h-full rounded-full bg-[var(--series-income)]" style={{ width: `${(h.incomeMinor / maxIncome) * 100}%` }} />
                    </span>
                    <span className="mt-1 block truncate text-xs text-muted-foreground">
                      {empty
                        ? "Nothing logged"
                        : h.topIncome
                          ? `Mostly ${h.topIncome.icon ? `${h.topIncome.icon} ` : ""}${h.topIncome.name} · ${h.incomeCount} in · ${h.expenseCount} out`
                          : `${h.expenseCount} ${h.expenseCount === 1 ? "expense" : "expenses"}, no income`}
                    </span>
                  </button>
                  <span className="text-right">
                    <span className="tabular block text-sm font-semibold text-success">{formatMoney(h.incomeMinor, currency)}</span>
                    <span className={cn("tabular block text-xs", h.netMinor < 0 ? "text-destructive" : "text-muted-foreground")}>
                      net {formatMoney(h.netMinor, currency, { signDisplay: "exceptZero" })}
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </Panel>
  );
}

function monthName(month: string) {
  return formatDateLabel(`${month}-01`, { month: "long" });
}

function withParam(params: URLSearchParams | ReturnType<typeof useSearchParams>, k: string, v: string) {
  const sp = new URLSearchParams(params.toString());
  sp.set(k, v);
  return sp.toString();
}

function BudgetDialog({ currency, overview, onClose }: { currency: string; overview: Overview; onClose: () => void }) {
  const { categories } = useAppData();
  const finCats = categories.filter((c) => c.kind === "finance");
  const initial = new Map(overview.budgetStatus.map((b) => [b.categoryId, minorToDecimalString(b.limitMinor, currency)]));
  const [overall, setOverall] = useState(overview.overallBudget ? minorToDecimalString(overview.overallBudget.limitMinor, currency) : "");
  const [byCat, setByCat] = useState<Record<string, string>>(Object.fromEntries(finCats.map((c) => [c.id, initial.get(c.id) ?? ""])));
  const [pending, start] = useTransition();
  return (
    <ResponsiveDialog open onOpenChange={(o) => !o && onClose()} title="Monthly budgets" description={`Amounts in ${currency}. Leave blank for no limit.`}>
      <form
        className="grid gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          start(async () => {
            const results = [await setBudgetAction(null, overall, currency)];
            for (const c of finCats) {
              const before = initial.get(c.id) ?? "";
              if ((byCat[c.id] ?? "") !== before) results.push(await setBudgetAction(c.id, byCat[c.id] ?? "", currency));
            }
            const failed = results.find((r) => !r.ok);
            if (failed && !failed.ok) return void toast.error(failed.error);
            toast.success("Budgets saved");
            onClose();
          });
        }}
      >
        <Field label="Overall monthly budget" htmlFor="b-all">
          <Input id="b-all" inputMode="decimal" value={overall} onChange={(e) => setOverall(e.target.value)} placeholder="No limit" />
        </Field>
        <div className="grid max-h-[45dvh] gap-2 overflow-y-auto">
          {finCats.map((c) => (
            <label key={c.id} className="flex items-center gap-3 text-sm">
              <span className="flex-1">{c.icon} {c.name}</span>
              <Input className="w-32" inputMode="decimal" value={byCat[c.id] ?? ""} onChange={(e) => setByCat({ ...byCat, [c.id]: e.target.value })} placeholder="—" aria-label={`${c.name} budget`} />
            </label>
          ))}
        </div>
        <Button type="submit" disabled={pending}>Save budgets</Button>
      </form>
    </ResponsiveDialog>
  );
}

function AccountDialog({ initial, onClose, onArchive }: { initial: Partial<Props["accounts"][number]>; onClose: () => void; onArchive: (id: string) => void }) {
  const [name, setName] = useState(initial.name ?? "");
  const [type, setType] = useState(initial.type ?? "checking");
  const [currency, setCurrency] = useState(initial.currency ?? "USD");
  const [opening, setOpening] = useState(initial.openingBalanceMinor !== undefined ? minorToDecimalString(initial.openingBalanceMinor, initial.currency ?? "USD") : "");
  const [pending, start] = useTransition();
  return (
    <ResponsiveDialog open onOpenChange={(o) => !o && onClose()} title={initial.id ? "Edit account" : "New account"} description="Manual tracking only. Never enter bank passwords or card numbers.">
      <form
        className="grid gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          start(async () => {
            const r = await upsertAccountAction({ id: initial.id, name, type, currency, openingBalance: opening || "0" });
            if (!r.ok) return void toast.error(r.error);
            toast.success("Account saved");
            onClose();
          });
        }}
      >
        <Field label="Name" htmlFor="a-name"><Input id="a-name" value={name} onChange={(e) => setName(e.target.value)} required maxLength={60} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Type" htmlFor="a-type">
            <NativeSelect id="a-type" value={type} onChange={(e) => setType(e.target.value)}>
              {["checking", "savings", "cash", "credit", "other"].map((t) => <option key={t} value={t} className="capitalize">{t}</option>)}
            </NativeSelect>
          </Field>
          <Field label="Currency" htmlFor="a-cur">
            <NativeSelect id="a-cur" value={currency} onChange={(e) => setCurrency(e.target.value)}>
              {SUPPORTED_CURRENCIES.map((c) => <option key={c}>{c}</option>)}
            </NativeSelect>
          </Field>
        </div>
        <Field label="Starting balance" htmlFor="a-open" hint="What the account held when you started tracking. Can be negative.">
          <Input id="a-open" inputMode="decimal" value={opening} onChange={(e) => setOpening(e.target.value)} placeholder="0.00" />
        </Field>
        <div className="flex gap-2">
          {initial.id && <Button type="button" variant="ghost" onClick={() => onArchive(initial.id!)}>Archive</Button>}
          <Button type="submit" className="flex-1" disabled={pending}>Save</Button>
        </div>
      </form>
    </ResponsiveDialog>
  );
}

function GoalDialog({ initial, onClose, onDelete }: { initial: Partial<Props["goals"][number]>; onClose: () => void; onDelete: (id: string) => void }) {
  const cur = initial.currency ?? "USD";
  const [name, setName] = useState(initial.name ?? "");
  const [icon, setIcon] = useState<string | null>(initial.icon ?? "🐷");
  const [target, setTarget] = useState(initial.targetMinor ? minorToDecimalString(initial.targetMinor, cur) : "");
  const [saved, setSaved] = useState(initial.savedMinor ? minorToDecimalString(initial.savedMinor, cur) : "");
  const [pending, start] = useTransition();
  return (
    <ResponsiveDialog open onOpenChange={(o) => !o && onClose()} title={initial.id ? "Savings goal" : "New savings goal"}>
      <form
        className="grid gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          start(async () => {
            const r = await upsertSavingsGoalAction({ id: initial.id, name, icon, target, saved: saved || "0", currency: cur });
            if (!r.ok) return void toast.error(r.error);
            toast.success("Goal saved 🌱");
            onClose();
          });
        }}
      >
        <div className="grid grid-cols-[1fr_auto] gap-3">
          <Field label="Name" htmlFor="g-name"><Input id="g-name" value={name} onChange={(e) => setName(e.target.value)} required placeholder="e.g. Trip to Kyoto" /></Field>
          <Field label="Icon"><EmojiPicker value={icon} onChange={setIcon} /></Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label={`Target (${cur})`} htmlFor="g-target"><Input id="g-target" inputMode="decimal" value={target} onChange={(e) => setTarget(e.target.value)} required /></Field>
          <Field label={`Saved so far (${cur})`} htmlFor="g-saved"><Input id="g-saved" inputMode="decimal" value={saved} onChange={(e) => setSaved(e.target.value)} /></Field>
        </div>
        <div className="flex gap-2">
          {initial.id && <Button type="button" variant="ghost" onClick={() => onDelete(initial.id!)}>Delete</Button>}
          <Button type="submit" className="flex-1" disabled={pending}>Save</Button>
        </div>
      </form>
    </ResponsiveDialog>
  );
}
