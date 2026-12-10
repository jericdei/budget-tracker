import {
  getBudgetCategories,
  getSpendingByCategory,
  getTotalPeriodIncome,
  getCurrentPeriodLabel,
} from "@/lib/db/actions";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { AddBudgetCategoryDialog } from "./add-budget-dialog";
import { AddFundsDialog } from "@/components/add-funds-dialog";
import { BudgetCategoryRow } from "./budget-category-row";
import { formatCurrency } from "@/lib/format";
import { EmptyState, PageHeader, cardClass } from "@/components/fun";
import { Coins, PiggyBank, Target } from "lucide-react";

export default async function BudgetPage() {
  const [categories, spendingByCategory, periodIncome, periodLabel] = await Promise.all([
    getBudgetCategories(),
    getSpendingByCategory(),
    getTotalPeriodIncome(),
    getCurrentPeriodLabel(),
  ]);

  const spendingMap = new Map(
    spendingByCategory.map((s) => [s.categoryId, s])
  );

  const totalAllocated = categories.reduce(
    (acc, c) => acc + Number(c.allocatedAmount),
    0
  );

  const unallocated = periodIncome - totalAllocated;
  const allocatedPct =
    periodIncome > 0 ? Math.min(100, (totalAllocated / periodIncome) * 100) : 0;

  return (
    <div className="space-y-6 sm:space-y-8">
      <PageHeader
        icon={PiggyBank}
        title="Budget"
        subtitle={`${periodLabel} · Give every peso a job`}
        actions={<AddBudgetCategoryDialog />}
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
        <div className="relative animate-in overflow-hidden rounded-3xl bg-gradient-to-br from-violet-600 to-fuchsia-500 p-5 text-white shadow-xl shadow-violet-500/25 fade-in slide-in-from-bottom-2 duration-500">
          <div aria-hidden className="absolute -top-10 -right-8 size-32 rounded-full bg-white/10" />
          <div className="relative flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 text-sm font-medium text-white/80">
                <Coins className="size-4" /> Funds this period
              </p>
              <p className="mt-1 font-display text-3xl font-semibold break-words">
                {formatCurrency(periodIncome)}
              </p>
            </div>
            <AddFundsDialog variant="hero" />
          </div>
        </div>

        <div className="animate-in rounded-3xl border border-violet-100 bg-card/90 p-5 shadow-sm fade-in slide-in-from-bottom-2 duration-700 dark:border-white/10">
          <p className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
            <Target className="size-4" /> Total period budget
          </p>
          <p className="mt-1 font-display text-3xl font-semibold break-words">
            {formatCurrency(totalAllocated)}
          </p>
          <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              className={`h-full origin-left animate-grow rounded-full bg-gradient-to-r ${
                unallocated < 0
                  ? "from-rose-500 to-red-500"
                  : "from-violet-500 to-fuchsia-500"
              }`}
              style={{ width: `${allocatedPct}%` }}
            />
          </div>
          <p
            className={`mt-2 text-sm font-medium ${
              unallocated < 0 ? "text-rose-600 dark:text-rose-400" : "text-muted-foreground"
            }`}
          >
            {unallocated < 0
              ? `${formatCurrency(-unallocated)} more than your funds`
              : `${formatCurrency(unallocated)} still unassigned`}
          </p>
        </div>
      </div>

      <Card className={cardClass}>
        <CardHeader>
          <CardTitle className="text-xl">Categories</CardTitle>
          <CardDescription>
            Plan spending per period (1st–15th or 16th–30th). Transactions
            automatically deduct from these categories.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {categories.length === 0 ? (
            <EmptyState
              icon={PiggyBank}
              title="Let's build your budget"
              description="Add your first category, like groceries, rent, or savings."
              action={<AddBudgetCategoryDialog />}
            />
          ) : (
            <div className="space-y-2">
              {categories.map((cat) => {
                const spending = spendingMap.get(cat.id);
                return (
                  <BudgetCategoryRow
                    key={cat.id}
                    category={{
                      id: cat.id,
                      name: cat.name,
                      type: cat.type,
                      allocatedAmount: Number(cat.allocatedAmount),
                    }}
                    spent={spending?.spent ?? 0}
                    remaining={spending?.remaining ?? Number(cat.allocatedAmount)}
                  />
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
