import { getDebts, getLinkableCategories } from "@/lib/db/debts";
import { getCreditCards } from "@/lib/db/cards";
import { getBudgetCategories } from "@/lib/db/actions";
import { EmptyState, PageHeader } from "@/components/fun";
import { formatCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";
import { CalendarRange, CreditCard, Landmark, Mountain, PartyPopper, Trophy } from "lucide-react";
import { DebtCard } from "./debt-card";
import { DebtFormDialog } from "./debt-form-dialog";
import { CardFormDialog } from "./card-form-dialog";
import { CreditCardTile } from "./credit-card-tile";

export default async function DebtsPage() {
  const [debts, linkable, cards, allCategories] = await Promise.all([
    getDebts(),
    getLinkableCategories(),
    getCreditCards(),
    getBudgetCategories(),
  ]);
  const categories = allCategories.map((c) => ({ id: c.id, name: c.name }));

  const debtLeft = debts.reduce((acc, d) => acc + d.balance, 0);
  const cardsLeft = cards.reduce((acc, c) => acc + c.balance, 0);
  const plansLeft = cards.reduce(
    (acc, c) => acc + c.plans.reduce((a, p) => a + p.remaining, 0),
    0
  );
  const totalLeft = debtLeft + cardsLeft + plansLeft;

  const totalOriginal = debts.reduce((acc, d) => acc + d.originalAmount, 0);
  const totalPaid = debts.reduce((acc, d) => acc + Math.min(d.paid, d.originalAmount), 0);
  const pct = totalOriginal > 0 ? (totalPaid / totalOriginal) * 100 : 0;
  const paidOffCount = debts.filter((d) => d.balance <= 0).length;

  const hasAnything = debts.length > 0 || cards.length > 0;
  const allDone = hasAnything && totalLeft <= 0;

  return (
    <div className="space-y-6 sm:space-y-8">
      <PageHeader
        icon={CreditCard}
        title="Debts & cards"
        subtitle="Everything you still have to pay, in one place"
        actions={
          <>
            <DebtFormDialog linkableCategories={linkable} />
            <CardFormDialog />
          </>
        }
      />

      {hasAnything && (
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
            <div
              className={cn(
                "grid max-w-xl gap-2 text-sm",
                plansLeft > 0 ? "grid-cols-1 min-[420px]:grid-cols-3" : "grid-cols-2"
              )}
            >
              <div className="rounded-2xl bg-white/15 px-3 py-2 backdrop-blur">
                <p className="flex items-center gap-1.5 text-xs text-white/80">
                  <Landmark className="size-3.5" /> Debts
                </p>
                <p className="font-display text-lg font-semibold">{formatCurrency(debtLeft)}</p>
              </div>
              <div className="rounded-2xl bg-white/15 px-3 py-2 backdrop-blur">
                <p className="flex items-center gap-1.5 text-xs text-white/80">
                  <CreditCard className="size-3.5" /> Credit cards
                </p>
                <p className="font-display text-lg font-semibold">{formatCurrency(cardsLeft)}</p>
              </div>
              {plansLeft > 0 && (
                <div className="rounded-2xl bg-white/15 px-3 py-2 backdrop-blur">
                  <p className="flex items-center gap-1.5 text-xs text-white/80">
                    <CalendarRange className="size-3.5" /> Installments
                  </p>
                  <p className="font-display text-lg font-semibold">{formatCurrency(plansLeft)}</p>
                </div>
              )}
            </div>
            {debts.length > 0 && (
              <div className="space-y-2">
                <div className="h-3 w-full overflow-hidden rounded-full bg-white/20">
                  <div
                    className="h-full origin-left animate-grow rounded-full bg-white shadow-[0_0_12px_rgba(255,255,255,0.6)]"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm text-white/85">
                  <span className="flex items-center gap-1.5">
                    <PartyPopper className="size-4" />
                    {paidOffCount === 0
                      ? "Your first payoff is coming. Keep going!"
                      : `${paidOffCount} of ${debts.length} debt${debts.length === 1 ? "" : "s"} paid off`}
                  </span>
                  <span className="font-semibold">{Math.round(pct)}% of debts paid</span>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {!hasAnything && (
        <EmptyState
          icon={CreditCard}
          title="Nothing to pay. Nice!"
          description="Add a loan or installment as a debt, or add a credit card to track what you charge on it."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <DebtFormDialog linkableCategories={linkable} />
              <CardFormDialog />
            </div>
          }
        />
      )}

      {cards.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xl font-semibold">Credit cards</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {cards.map((c, i) => (
              <CreditCardTile key={c.id} card={c} index={i} categories={categories} />
            ))}
          </div>
        </section>
      )}

      {debts.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xl font-semibold">Debts</h2>
          <div className="grid grid-cols-1 gap-3 sm:gap-4 lg:grid-cols-2">
            {debts.map((d) => (
              <DebtCard key={d.id} debt={d} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
