"use client";

import { Panel, PanelTitle } from "@/components/app/primitives";
import { useQuickAdd } from "@/components/app/quick-add";
import { CalculatorPanel, FinanceTools } from "./calculator";

export function CalculatorPageClient() {
  const qa = useQuickAdd();
  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,420px)_1fr]">
      <Panel>
        <CalculatorPanel onUseAmount={(type, amount) => qa.openTransaction({ type, amount })} />
      </Panel>
      <div className="grid content-start gap-5">
        <Panel>
          <PanelTitle>Money helpers</PanelTitle>
          <FinanceTools onUse={(amount) => qa.openTransaction({ type: "expense", amount })} />
          <p className="mt-3 text-xs text-muted-foreground">Tap a result to start an expense with that amount.</p>
        </Panel>
        <Panel>
          <PanelTitle>Tips</PanelTitle>
          <ul className="grid gap-1.5 text-sm text-muted-foreground">
            <li>Keyboard works on desktop: digits, + − * / ( ) %, Enter for =, Backspace, Esc to clear.</li>
            <li><span className="font-mono">200 + 10%</span> adds ten percent (220). <span className="font-mono">200 × 10%</span> gives 20.</li>
            <li>Results use exact decimal math, so 0.1 + 0.2 is 0.3.</li>
            <li>History is only your calculations. It never creates transactions on its own.</li>
          </ul>
        </Panel>
      </div>
    </div>
  );
}
