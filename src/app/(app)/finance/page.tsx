import { PageHeader } from "@/components/app/primitives";
import { FinanceBoard } from "@/components/finance/finance-board";
import { db } from "@/db";
import { monthOf, todayInTz } from "@/lib/dates";
import { requireUser } from "@/server/auth-guard";
import { financeOverview, listAccounts, listSavingsGoals, listTransactions, monthlyHistory, monthlyTrend } from "@/server/services/finance";
import { getPreferences } from "@/server/services/preferences";

export const metadata = { title: "Finance" };

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const PAGE = 100;

export default async function FinancePage(props: PageProps<"/finance">) {
  const sp = await props.searchParams;
  const user = await requireUser();
  const prefs = await getPreferences(db, user.id);
  const today = todayInTz(prefs.timeZone);
  const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(one(sp.month)) ? one(sp.month) : monthOf(today);
  const q = one(sp.q).slice(0, 100);
  const type = ["income", "expense"].includes(one(sp.type)) ? (one(sp.type) as "income") : undefined;
  const cat = one(sp.cat).slice(0, 64);
  const page = Math.max(1, Math.min(1000, Number(one(sp.page)) || 1));
  const newType = one(sp.new);
  const amount = one(sp.amount);

  const currentMonth = monthOf(today);
  const [overview, trend, txs, accounts, goals, history] = await Promise.all([
    financeOverview(db, user.id, month, prefs.currency),
    monthlyTrend(db, user.id, month, prefs.currency, 6),
    listTransactions(db, user.id, { month, q: q || undefined, type, categoryId: cat || undefined, limit: PAGE, offset: (page - 1) * PAGE }),
    listAccounts(db, user.id),
    listSavingsGoals(db, user.id),
    // History always ends at the current month (or the viewed month, if it's in the future).
    monthlyHistory(db, user.id, month > currentMonth ? month : currentMonth, prefs.currency, 12),
  ]);

  return (
    <>
      <PageHeader title="Finance" sticker="coin" subtitle="A calm, private budget planner. Amounts you enter — never linked to a bank." />
      <FinanceBoard
        overview={overview}
        trend={trend}
        transactions={txs.rows}
        hasMore={txs.hasMore}
        page={page}
        filters={{ q, type: type ?? "", cat }}
        accounts={accounts}
        goals={goals}
        history={history}
        currentMonth={currentMonth}
        prefill={(newType === "expense" || newType === "income") && /^\d+(\.\d+)?$/.test(amount) ? { type: newType, amount } : null}
      />
    </>
  );
}
