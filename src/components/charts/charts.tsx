"use client";

import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatDateLabel } from "@/lib/dates";
import { formatMoney } from "@/lib/money";

/**
 * Charts follow the dataviz rules: one y-axis, recessive grid, thin marks with rounded data-ends,
 * text in ink tokens (never series colors), a legend when there are 2+ series, hover tooltips,
 * and a visually-hidden data table for screen readers.
 */

const axis = { stroke: "var(--muted-foreground)", fontSize: 11, tickLine: false, axisLine: false } as const;

function TipBox({ children }: { children: React.ReactNode }) {
  return <div className="rounded-xl border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-soft">{children}</div>;
}

function Swatch({ color }: { color: string }) {
  return <span className="inline-block size-2.5 rounded-[3px]" style={{ background: color }} aria-hidden />;
}

const monthLabel = (m: string) => formatDateLabel(`${m}-01`, { month: "short" });

export function CashflowChart({ data, currency }: { data: Array<{ month: string; incomeMinor: number; expenseMinor: number }>; currency: string }) {
  const rows = data.map((d) => ({ ...d, income: d.incomeMinor, expense: d.expenseMinor }));
  return (
    <figure>
      <div className="mb-2 flex gap-4 text-xs text-muted-foreground" aria-hidden>
        <span className="flex items-center gap-1.5"><Swatch color="var(--series-income)" /> Income</span>
        <span className="flex items-center gap-1.5"><Swatch color="var(--series-expense)" /> Expenses</span>
      </div>
      <div className="h-56" aria-hidden>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={rows} barGap={2} barCategoryGap="28%" margin={{ top: 4, right: 4, bottom: 0, left: -8 }}>
            <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="0" />
            <XAxis dataKey="month" tickFormatter={monthLabel} {...axis} />
            <YAxis {...axis} width={56} tickFormatter={(v: number) => formatMoney(v, currency, { compact: true })} />
            <Tooltip
              cursor={{ fill: "var(--muted)", opacity: 0.5 }}
              content={({ active, payload, label }) =>
                active && payload?.length ? (
                  <TipBox>
                    <p className="mb-1 font-medium">{formatDateLabel(`${label}-01`, { month: "long", year: "numeric" })}</p>
                    <p className="flex items-center gap-1.5"><Swatch color="var(--series-income)" /> Income <span className="tabular ml-auto pl-3 font-medium">{formatMoney(Number(payload[0]?.value ?? 0), currency)}</span></p>
                    <p className="flex items-center gap-1.5"><Swatch color="var(--series-expense)" /> Expenses <span className="tabular ml-auto pl-3 font-medium">{formatMoney(Number(payload[1]?.value ?? 0), currency)}</span></p>
                  </TipBox>
                ) : null
              }
            />
            <Bar dataKey="income" name="Income" fill="var(--series-income)" radius={[4, 4, 0, 0]} maxBarSize={22} />
            <Bar dataKey="expense" name="Expenses" fill="var(--series-expense)" radius={[4, 4, 0, 0]} maxBarSize={22} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <table className="sr-only">
        <caption>Income and expenses by month</caption>
        <thead>
          <tr><th>Month</th><th>Income</th><th>Expenses</th></tr>
        </thead>
        <tbody>
          {data.map((d) => (
            <tr key={d.month}>
              <td>{monthLabel(d.month)}</td>
              <td>{formatMoney(d.incomeMinor, currency)}</td>
              <td>{formatMoney(d.expenseMinor, currency)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

export function DailyBars({ data, label }: { data: Array<{ day: string; value: number }>; label: string }) {
  return (
    <figure>
      <div className="h-44" aria-hidden>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} barCategoryGap="20%" margin={{ top: 4, right: 4, bottom: 0, left: -24 }}>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis dataKey="day" tickFormatter={(d: string) => formatDateLabel(d, { day: "numeric" })} interval="preserveStartEnd" minTickGap={16} {...axis} />
            <YAxis allowDecimals={false} {...axis} width={40} />
            <Tooltip
              cursor={{ fill: "var(--muted)", opacity: 0.5 }}
              content={({ active, payload, label: l }) =>
                active && payload?.length ? (
                  <TipBox>
                    <p className="font-medium">{formatDateLabel(String(l), { weekday: "short", month: "short", day: "numeric" })}</p>
                    <p>{label}: <span className="tabular font-medium">{String(payload[0].value)}</span></p>
                  </TipBox>
                ) : null
              }
            />
            <Bar dataKey="value" name={label} fill="var(--primary)" radius={[4, 4, 0, 0]} maxBarSize={16} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <table className="sr-only">
        <caption>{label} per day</caption>
        <tbody>
          {data.map((d) => (
            <tr key={d.day}><td>{d.day}</td><td>{d.value}</td></tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

const MOOD_LABEL = ["", "Rough", "Low", "Okay", "Good", "Great"];

export function MoodLine({ data }: { data: Array<{ day: string; mood: number | null }> }) {
  return (
    <figure>
      <div className="h-44" aria-hidden>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 4 }}>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis dataKey="day" tickFormatter={(d: string) => formatDateLabel(d, { day: "numeric" })} interval="preserveStartEnd" minTickGap={16} {...axis} />
            <YAxis domain={[1, 5]} ticks={[1, 3, 5]} tickFormatter={(v: number) => MOOD_LABEL[v]} {...axis} width={48} />
            <Tooltip
              cursor={{ stroke: "var(--border)" }}
              content={({ active, payload, label }) =>
                active && payload?.length && payload[0].value ? (
                  <TipBox>
                    <p className="font-medium">{formatDateLabel(String(label), { weekday: "short", month: "short", day: "numeric" })}</p>
                    <p>Mood: {MOOD_LABEL[Number(payload[0].value)]}</p>
                  </TipBox>
                ) : null
              }
            />
            <Line type="monotone" dataKey="mood" stroke="var(--primary)" strokeWidth={2} connectNulls dot={{ r: 4, strokeWidth: 2, stroke: "var(--card)", fill: "var(--primary)" }} activeDot={{ r: 5 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <table className="sr-only">
        <caption>Mood by day</caption>
        <tbody>
          {data.filter((d) => d.mood).map((d) => (
            <tr key={d.day}><td>{d.day}</td><td>{MOOD_LABEL[d.mood!]}</td></tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

/** Magnitude by category: a labelled horizontal bar list (clearer than a pie). */
export function CategoryBars({
  items,
  currency,
  tone = "expense",
}: {
  items: Array<{ name: string; icon: string | null; amountMinor: number; share: number }>;
  currency: string;
  tone?: "expense" | "income";
}) {
  const max = Math.max(1, ...items.map((i) => i.amountMinor));
  return (
    <ul className="grid gap-3">
      {items.map((i) => (
        <li key={i.name} className="grid gap-1.5">
          <div className="flex items-center gap-2 text-sm">
            <span aria-hidden>{i.icon ?? "•"}</span>
            <span className="min-w-0 flex-1 truncate">{i.name}</span>
            <span className="tabular font-medium">{formatMoney(i.amountMinor, currency)}</span>
            <span className="tabular w-11 text-right text-xs text-muted-foreground">{i.share}%</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-muted" aria-hidden>
            <div className={tone === "income" ? "h-full rounded-full bg-[var(--series-income)]" : "h-full rounded-full bg-[var(--series-expense)]"} style={{ width: `${(i.amountMinor / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
