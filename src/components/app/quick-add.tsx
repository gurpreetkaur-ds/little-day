"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { EventEditor, emptyEventDraft, type EventDraft } from "@/components/calendar/event-editor";
import { TransactionEditor, emptyTxDraft, type TxDraft } from "@/components/finance/transaction-editor";
import { JournalEditor, type JournalDraft } from "@/components/selfcare/journal-editor";
import { TaskEditor, emptyTaskDraft, type TaskDraft } from "@/components/tasks/task-editor";
import { useAppData } from "./app-data";

type Open =
  | { kind: "task"; draft: TaskDraft }
  | { kind: "event"; draft: EventDraft }
  | { kind: "transaction"; draft: TxDraft }
  | { kind: "journal"; draft: JournalDraft };

type QuickAddApi = {
  openTask: (d?: Partial<TaskDraft>) => void;
  openEvent: (d?: Partial<EventDraft>) => void;
  openTransaction: (d?: Partial<TxDraft>) => void;
  openJournal: (d?: Partial<JournalDraft>) => void;
};

const Ctx = createContext<QuickAddApi | null>(null);

/** One place that owns every create/edit dialog, so any page (or the calculator) can open them. */
export function QuickAddProvider({ children }: { children: React.ReactNode }) {
  const { today, prefs, accounts } = useAppData();
  const [state, setState] = useState<Open | null>(null);
  const [seq, setSeq] = useState(0);

  const show = useCallback((o: Open) => {
    setSeq((s) => s + 1);
    setState(o);
  }, []);

  const api = useMemo<QuickAddApi>(
    () => ({
      openTask: (d) => show({ kind: "task", draft: emptyTaskDraft(d) }),
      openEvent: (d) => show({ kind: "event", draft: emptyEventDraft({ startDate: today, timeZone: prefs.timeZone, ...d }) }),
      openTransaction: (d) =>
        show({ kind: "transaction", draft: emptyTxDraft({ currency: prefs.currency, occurredOn: today, accountId: d?.id ? "" : (accounts[0]?.id ?? ""), ...d }) }),
      openJournal: (d) => show({ kind: "journal", draft: { kind: "note", title: "", body: "", icon: null, stickers: [], ...d } }),
    }),
    [show, today, prefs.timeZone, prefs.currency, accounts],
  );

  const close = (o: boolean) => !o && setState(null);

  return (
    <Ctx.Provider value={api}>
      {children}
      {state?.kind === "task" && <TaskEditor key={seq} open onOpenChange={close} initial={state.draft} />}
      {state?.kind === "event" && <EventEditor key={seq} open onOpenChange={close} initial={state.draft} />}
      {state?.kind === "transaction" && <TransactionEditor key={seq} open onOpenChange={close} initial={state.draft} />}
      {state?.kind === "journal" && <JournalEditor key={seq} open onOpenChange={close} initial={state.draft} />}
    </Ctx.Provider>
  );
}

export function useQuickAdd(): QuickAddApi {
  const v = useContext(Ctx);
  if (!v) throw new Error("useQuickAdd must be used inside QuickAddProvider");
  return v;
}
