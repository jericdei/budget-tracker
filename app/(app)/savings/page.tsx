import { getEnvelopes } from "@/lib/db/savings";
import { getBudgetCategories } from "@/lib/db/actions";
import { EmptyState, PageHeader } from "@/components/fun";
import { formatCurrency } from "@/lib/format";
import { Mail, PiggyBank, Sparkles } from "lucide-react";
import { EnvelopeCard } from "./envelope-card";
import { EnvelopeFormDialog } from "./envelope-form-dialog";

export default async function SavingsPage() {
  const [envelopes, categories] = await Promise.all([
    getEnvelopes(),
    getBudgetCategories(),
  ]);

  const totalSaved = envelopes.reduce((acc, e) => acc + e.balance, 0);
  const withGoal = envelopes.flatMap((e) =>
    e.goalAmount === null ? [] : [{ balance: e.balance, goal: e.goalAmount }],
  );
  const totalGoal = withGoal.reduce((acc, e) => acc + e.goal, 0);
  // Cap each envelope at its target so one overfilled envelope doesn't hide the others.
  const towardGoals = withGoal.reduce(
    (acc, e) => acc + Math.min(Math.max(e.balance, 0), e.goal),
    0,
  );
  const pct = totalGoal > 0 ? (towardGoals / totalGoal) * 100 : 0;
  const reachedCount = withGoal.filter((e) => e.balance >= e.goal).length;
  const categoryOptions = categories.map((c) => ({ id: c.id, name: c.name }));

  return (
    <div className="space-y-6 sm:space-y-8">
      <PageHeader
        icon={PiggyBank}
        title="Savings"
        subtitle="Fill up envelopes for the things that matter"
        actions={<EnvelopeFormDialog />}
      />

      {envelopes.length > 0 && (
        <section className="relative animate-in overflow-hidden rounded-[2rem] bg-gradient-to-br from-violet-600 via-purple-600 to-fuchsia-500 p-6 text-white shadow-2xl shadow-violet-500/30 fade-in slide-in-from-bottom-4 duration-700 sm:p-8">
          <div
            aria-hidden
            className="absolute -top-16 -right-10 size-56 rounded-full bg-white/10"
          />
          <div
            aria-hidden
            className="absolute top-6 right-6 hidden animate-float sm:block"
          >
            <PiggyBank className="size-20 text-white/25" strokeWidth={1.5} />
          </div>
          <div className="relative space-y-5">
            <div>
              <p className="text-sm font-medium text-white/80">Total saved</p>
              <p className="mt-1 font-display text-4xl font-semibold tracking-tight break-words sm:text-5xl">
                {formatCurrency(totalSaved)}
              </p>
            </div>
            {withGoal.length > 0 && (
              <div className="space-y-2">
                <div className="h-3 w-full overflow-hidden rounded-full bg-white/20">
                  <div
                    className="h-full origin-left animate-grow rounded-full bg-white shadow-[0_0_12px_rgba(255,255,255,0.6)]"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm text-white/85">
                  <span>Toward {formatCurrency(totalGoal)} in targets</span>
                  <span className="font-semibold">{Math.round(pct)}%</span>
                </div>
              </div>
            )}
            <div className="inline-flex items-center gap-2 rounded-2xl bg-white/15 px-3 py-2 text-sm font-medium backdrop-blur">
              <Sparkles className="size-4" />
              {reachedCount === 0
                ? "Every peso counts. Keep stuffing those envelopes!"
                : `${reachedCount} of ${withGoal.length} target${withGoal.length === 1 ? "" : "s"} reached`}
            </div>
          </div>
        </section>
      )}

      {envelopes.length === 0 ? (
        <EmptyState
          icon={Mail}
          title="No envelopes yet"
          description="Create an envelope, like an emergency fund or a trip, and fill it up over time. Add a target if you have one."
          action={<EnvelopeFormDialog />}
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
          {envelopes.map((e) => (
            <EnvelopeCard
              key={e.id}
              envelope={e}
              categories={categoryOptions}
            />
          ))}
        </div>
      )}
    </div>
  );
}
