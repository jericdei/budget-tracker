import { getDebts } from "@/lib/db/debts";
import { getBudgetCategories } from "@/lib/db/actions";
import { EmptyState, PageHeader } from "@/components/fun";
import { formatCurrency } from "@/lib/format";
import { CreditCard, Mountain, PartyPopper, Trophy } from "lucide-react";
import { DebtCard } from "./debt-card";
import { DebtFormDialog } from "./debt-form-dialog";

export default async function DebtsPage() {
  const [debts, categories] = await Promise.all([getDebts(), getBudgetCategories()]);

  const totalOriginal = debts.reduce((acc, d) => acc + d.originalAmount, 0);
  const totalPaid = debts.reduce((acc, d) => acc + Math.min(d.paid, d.originalAmount), 0);
  const totalLeft = debts.reduce((acc, d) => acc + d.balance, 0);
  const paidOffCount = debts.filter((d) => d.balance <= 0).length;
  const pct = totalOriginal > 0 ? (totalPaid / totalOriginal) * 100 : 0;
  const categoryOptions = categories.map((c) => ({ id: c.id, name: c.name }));

  const allDone = debts.length > 0 && totalLeft <= 0;

  return (
    <div className="space-y-6 sm:space-y-8">
      <PageHeader
        icon={CreditCard}
        title="Debts"
        subtitle="Chip away at what you owe, one payment at a time"
        actions={<DebtFormDialog />}
      />

      {debts.length > 0 && (
        <section className="relative animate-in overflow-hidden rounded-[2rem] bg-gradient-to-br from-violet-600 via-purple-600 to-fuchsia-500 p-6 text-white shadow-2xl shadow-violet-500/30 fade-in slide-in-from-bottom-4 duration-700 sm:p-8">
          <div aria-hidden className="absolute -top-16 -right-10 size-56 rounded-full bg-white/10" />
          <div aria-hidden className="absolute top-6 right-6 hidden animate-float sm:block">
            {allDone ? (
              <Trophy className="size-20 text-white/25" strokeWidth={1.5} />
            ) : (
              <Mountain className="size-20 text-white/25" strokeWidth={1.5} />
            )}
          </div>
          <div className="relative space-y-5">
            <div>
              <p className="text-sm font-medium text-white/80">
                {allDone ? "You're debt-free!" : "Total left to pay"}
              </p>
              <p className="mt-1 font-display text-4xl font-semibold tracking-tight break-words sm:text-5xl">
                {formatCurrency(totalLeft)}
              </p>
            </div>
            <div className="space-y-2">
              <div className="h-3 w-full overflow-hidden rounded-full bg-white/20">
                <div
                  className="h-full origin-left animate-grow rounded-full bg-white shadow-[0_0_12px_rgba(255,255,255,0.6)]"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm text-white/85">
                <span>
                  {formatCurrency(totalPaid)} paid of {formatCurrency(totalOriginal)}
                </span>
                <span className="font-semibold">{Math.round(pct)}% done</span>
              </div>
            </div>
            <div className="inline-flex items-center gap-2 rounded-2xl bg-white/15 px-3 py-2 text-sm font-medium backdrop-blur">
              <PartyPopper className="size-4" />
              {paidOffCount === 0
                ? "Your first payoff is coming. Keep going!"
                : `${paidOffCount} of ${debts.length} debt${debts.length === 1 ? "" : "s"} paid off`}
            </div>
          </div>
        </section>
      )}

      {debts.length === 0 ? (
        <EmptyState
          icon={CreditCard}
          title="No debts tracked"
          description="Add a loan, installment, or anything you owe and watch the balance shrink."
          action={<DebtFormDialog />}
        />
      ) : (
        <div className="grid gap-3 sm:gap-4 lg:grid-cols-2">
          {debts.map((d) => (
            <DebtCard key={d.id} debt={d} categories={categoryOptions} />
          ))}
        </div>
      )}
    </div>
  );
}
