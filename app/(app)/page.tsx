import Link from "next/link";
import {
  getTotalPeriodIncome,
  getSpendingByCategory,
  getTransactions,
  getBudgetCategories,
  getCurrentPeriodLabel,
  getFundsBySource,
} from "@/lib/db/actions";
import { FUND_SOURCES, FUND_SOURCE_LABELS } from "@/lib/constants";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BudgetPieChart } from "@/components/budget-pie-chart";
import { BudgetBreakdownList } from "@/components/budget-breakdown-list";
import { formatCurrency } from "@/lib/format";
import { TransactionRow } from "@/app/(app)/transactions/transaction-row";
import { AddTransactionDialog } from "@/app/(app)/transactions/add-transaction-dialog";
import { StartNewPeriodDialog } from "@/components/start-new-period-dialog";
import { AddFundsDialog } from "@/components/add-funds-dialog";
import { EmptyState, FUND_SOURCE_LOOK, cardClass } from "@/components/fun";
import { getTotalDebtBalance } from "@/lib/db/debts";
import { getTotalSaved } from "@/lib/db/savings";
import { getCardOptions, getCardTotals } from "@/lib/db/cards";
import {
  ArrowRight,
  CreditCard,
  Flame,
  PartyPopper,
  PiggyBank,
  Receipt,
  Rocket,
  Siren,
  Smile,
  Target,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";

function greeting() {
  const hour = Number(
    new Date().toLocaleString("en-US", {
      timeZone: "Asia/Manila",
      hour: "numeric",
      hour12: false,
    })
  );
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function moodFor(
  income: number,
  spent: number
): { icon: LucideIcon; message: string } {
  if (income <= 0)
    return { icon: Rocket, message: "Add some funds to kick off this period!" };
  const ratio = spent / income;
  if (ratio > 1)
    return { icon: Siren, message: "Uh oh, you're over. Time to tighten the belt!" };
  if (ratio >= 0.85)
    return { icon: TriangleAlert, message: "Almost at the limit. Easy does it!" };
  if (ratio >= 0.5)
    return { icon: Smile, message: "Doing fine. Keep an eye on it." };
  return { icon: PartyPopper, message: "Looking great! Plenty of room left." };
}

export default async function DashboardPage() {
  const [
    periodIncome,
    spendingByCategory,
    recentTransactions,
    categories,
    periodLabel,
    debtLeft,
    totalSaved,
    fundsBySource,
    cards,
    cardTotals,
  ] = await Promise.all([
    getTotalPeriodIncome(),
    getSpendingByCategory(),
    getTransactions(),
    getBudgetCategories(),
    getCurrentPeriodLabel(),
    getTotalDebtBalance(),
    getTotalSaved(),
    getFundsBySource(),
    getCardOptions(),
    getCardTotals(),
  ]);

  const totalAllocated = spendingByCategory.reduce(
    (acc, c) => acc + c.allocatedAmount,
    0
  );
  const totalSpent = spendingByCategory.reduce((acc, c) => acc + c.spent, 0);
  const remainingFunds = periodIncome - totalSpent;
  const overBudget = spendingByCategory.filter((c) => c.remaining < 0);
  const usedPct =
    periodIncome > 0 ? Math.min(100, (totalSpent / periodIncome) * 100) : 0;
  const mood = moodFor(periodIncome, totalSpent);
  const MoodIcon = mood.icon;

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Greeting */}
      <div className="flex animate-in flex-col gap-3 fade-in slide-in-from-bottom-2 duration-500 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-muted-foreground">{periodLabel}</p>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            {greeting()}!
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <AddTransactionDialog categories={categories} cards={cards} />
          <StartNewPeriodDialog />
        </div>
      </div>

      {/* Hero */}
      <section className="relative animate-in overflow-hidden rounded-[2rem] bg-gradient-to-br from-violet-600 via-purple-600 to-fuchsia-500 p-6 text-white shadow-2xl shadow-violet-500/30 fade-in slide-in-from-bottom-4 duration-700 sm:p-8">
        <div aria-hidden className="absolute -top-16 -right-10 size-56 rounded-full bg-white/10" />
        <div aria-hidden className="absolute -bottom-20 right-24 size-40 rounded-full bg-fuchsia-300/20" />
        <div aria-hidden className="absolute top-6 right-6 hidden animate-float sm:block">
          <PiggyBank className="size-20 text-white/25" strokeWidth={1.5} />
        </div>

        <div className="relative space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-sm font-medium text-white/80">Left to spend</p>
              <p className="mt-1 font-display text-4xl font-semibold tracking-tight break-words sm:text-5xl">
                {formatCurrency(remainingFunds)}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <div className="h-3 w-full overflow-hidden rounded-full bg-white/20">
              <div
                className="h-full origin-left animate-grow rounded-full bg-white shadow-[0_0_12px_rgba(255,255,255,0.6)]"
                style={{ width: `${usedPct}%` }}
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm text-white/85">
              <span>
                {formatCurrency(totalSpent)} spent of {formatCurrency(periodIncome)}
              </span>
              <span className="font-semibold">{Math.round(usedPct)}% used</span>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 rounded-2xl bg-white/15 px-3 py-2 text-sm font-medium backdrop-blur">
              <MoodIcon className="size-4 shrink-0" />
              {mood.message}
            </div>
            <AddFundsDialog variant="hero" />
          </div>
        </div>
      </section>

      {/* Funds by source */}
      <section className="animate-in rounded-3xl border border-violet-100 bg-card/90 p-4 shadow-sm fade-in slide-in-from-bottom-2 duration-700 sm:p-5 dark:border-white/10">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-lg font-semibold">Where your funds are</h2>
          <span className="text-xs text-muted-foreground">Added this period</span>
        </div>
        {periodIncome > 0 && (
          <div className="mt-3 flex h-3 w-full gap-1 overflow-hidden rounded-full">
            {FUND_SOURCES.filter((s) => fundsBySource[s] > 0).map((s) => (
              <div
                key={s}
                className={`h-full origin-left animate-grow rounded-full ${FUND_SOURCE_LOOK[s].bar}`}
                style={{ width: `${(fundsBySource[s] / periodIncome) * 100}%` }}
              />
            ))}
          </div>
        )}
        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3 sm:gap-3">
          {FUND_SOURCES.map((s) => {
            const look = FUND_SOURCE_LOOK[s];
            const Icon = look.icon;
            return (
              <div
                key={s}
                className="group flex min-w-0 items-center gap-3 rounded-2xl bg-muted/50 p-3 transition-colors hover:bg-accent"
              >
                <div
                  className={`flex size-10 shrink-0 items-center justify-center rounded-xl transition-transform group-hover:scale-110 group-hover:-rotate-6 ${look.bubble}`}
                >
                  <Icon className="size-5" />
                </div>
                <div className="flex min-w-0 flex-1 items-baseline justify-between gap-2 sm:block">
                  <p className="text-sm font-medium text-muted-foreground sm:text-xs">
                    {s === "receivable" ? "Receivables" : FUND_SOURCE_LABELS[s]}
                  </p>
                  <p className="font-display text-base font-semibold break-words tabular-nums sm:text-lg">
                    {formatCurrency(fundsBySource[s])}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Mini stats */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <MiniStat
          icon={Target}
          label="Period budget"
          value={formatCurrency(totalAllocated)}
          bubble="bg-violet-100 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300"
        />
        <MiniStat
          icon={Flame}
          label="Spent so far"
          value={formatCurrency(totalSpent)}
          bubble="bg-pink-100 text-pink-600 dark:bg-pink-500/15 dark:text-pink-300"
        />
        <MiniStat
          icon={CreditCard}
          label="Debts & cards"
          value={formatCurrency(debtLeft + cardTotals.balance + cardTotals.planRemaining)}
          href="/debts"
          bubble="bg-amber-100 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300"
        />
        <MiniStat
          icon={PiggyBank}
          label="Total saved"
          value={formatCurrency(totalSaved)}
          href="/savings"
          bubble="bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300"
        />
      </div>

      {overBudget.length > 0 && (
        <div className="animate-in rounded-3xl border border-amber-200 bg-amber-50 p-4 fade-in dark:border-amber-500/20 dark:bg-amber-500/10">
          <p className="flex items-center gap-2 font-display font-semibold text-amber-800 dark:text-amber-200">
            <Siren className="size-4" />
            Heads up! These went over budget
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {overBudget.map((cat) => (
              <span
                key={cat.categoryId}
                className="rounded-full bg-amber-200/80 px-3 py-1 text-xs font-semibold text-amber-900 dark:bg-amber-500/25 dark:text-amber-100"
              >
                {cat.categoryName}: {formatCurrency(-cat.remaining)} over
              </span>
            ))}
          </div>
        </div>
      )}

      <Card className={cardClass}>
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <CardTitle className="text-xl">Recent activity</CardTitle>
          <Button variant="ghost" size="sm" asChild>
            <Link href="/transactions">
              See all
              <ArrowRight className="size-4" />
            </Link>
          </Button>
        </CardHeader>
        <CardContent>
          {recentTransactions.length === 0 ? (
            <EmptyState
              icon={Receipt}
              title="Nothing here yet"
              description="Log your first expense and watch your budget come to life."
              action={<AddTransactionDialog categories={categories} cards={cards} />}
            />
          ) : (
            <div className="space-y-2">
              {recentTransactions.slice(0, 5).map((txn) => (
                <TransactionRow
                  key={txn.id}
                  transaction={{
                    id: txn.id,
                    amount: Number(txn.amount),
                    date: txn.date,
                    description: txn.description,
                    categoryId: txn.categoryId,
                    categoryName: txn.categoryName,
                    categoryType: txn.categoryType,
                    imageData: txn.imageData,
                    imageType: txn.imageType,
                    creditCardId: txn.creditCardId,
                    creditCardName: txn.creditCardName,
                  }}
                  categories={categories}
                  cards={cards}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className={cardClass}>
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <CardTitle className="text-xl">Where it&apos;s going</CardTitle>
          <Button variant="ghost" size="sm" asChild>
            <Link href="/budget">
              Manage
              <ArrowRight className="size-4" />
            </Link>
          </Button>
        </CardHeader>
        <CardContent>
          {spendingByCategory.length === 0 ? (
            <EmptyState
              icon={PiggyBank}
              title="No budget categories yet"
              description="Split your funds into categories so every peso has a job."
              action={
                <Button asChild>
                  <Link href="/budget">Create your budget</Link>
                </Button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-2">
              <div className="hidden md:sticky md:top-24 md:block">
                <BudgetPieChart data={spendingByCategory} />
              </div>
              <BudgetBreakdownList data={spendingByCategory} />
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function MiniStat({
  icon: Icon,
  label,
  value,
  bubble,
  href,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  bubble: string;
  href?: string;
}) {
  const Wrapper = href ? Link : "div";
  return (
    <Wrapper
      href={href as string}
      className="group flex min-w-0 animate-in flex-col gap-2 rounded-3xl border border-violet-100 bg-card/90 p-4 shadow-sm fade-in slide-in-from-bottom-2 duration-700 transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-violet-500/10 sm:flex-row sm:items-center sm:gap-3 dark:border-white/10">
      <div
        className={`flex size-11 shrink-0 items-center justify-center rounded-2xl transition-transform group-hover:-rotate-6 group-hover:scale-110 ${bubble}`}
      >
        <Icon className="size-5" />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-medium text-muted-foreground">{label}</p>
        <p className="font-display text-base font-semibold break-words tabular-nums sm:text-xl">
          {value}
        </p>
      </div>
    </Wrapper>
  );
}
