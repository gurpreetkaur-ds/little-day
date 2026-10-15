import { PageHeader } from "@/components/app/primitives";
import { CalculatorPageClient } from "@/components/calculator/calculator-page";

export const metadata = { title: "Calculator" };

export default function CalculatorPage() {
  return (
    <>
      <PageHeader title="Calculator" sticker="pencil" subtitle="Quick sums, discounts and splits — then send the result to a new expense." />
      <CalculatorPageClient />
    </>
  );
}
