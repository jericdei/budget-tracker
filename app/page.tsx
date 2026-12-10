import Link from "next/link";
import {
  getTotalPeriodIncome,
  getSpendingByCategory,
  getTransactions,
  getBudgetCategories,
  getCurrentPeriodLabel,
} from "@/lib/db/actions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { BudgetPieChart } from "@/components/budget-pie-chart";
import { BudgetBreakdownList } from "@/components/budget-breakdown-list";
import { formatCurrency } from "@/lib/format";
import { TransactionRow } from "@/app/transactions/transaction-row";
import { AddTransactionDialog } from "@/app/transactions/add-transaction-dialog";
import { StartNewPeriodDialog } from "@/components/start-new-period-dialog";
import { AddFundsDialog } from "@/components/add-funds-dialog";
import { ArrowRight, AlertCircle } from "lucide-react";

export default async function DashboardPage() {
  const [periodIncome, spendingByCategory, recentTransactions, categories, periodLabel] =
    await Promise.all([
      getTotalPeriodIncome(),
      getSpendingByCategory(),
      getTransactions(),
      getBudgetCategories(),
      getCurrentPeriodLabel(),
    ]);

  const totalAllocated = spendingByCategory.reduce(
    (acc, c) => acc + c.allocatedAmount,
    0
  );
  const totalSpent = spendingByCategory.reduce((acc, c) => acc + c.spent, 0);
  const remainingFunds = periodIncome - totalSpent;
  const overBudget = spendingByCategory.filter((c) => c.remaining < 0);

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl dark:text-slate-100">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-muted-foreground sm:text-base">
            {periodLabel} — Budget overview
          </p>
        </div>
        <div className="flex gap-2">
          <AddTransactionDialog categories={categories} />
          <StartNewPeriodDialog />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        <Card className="border-emerald-200/50 bg-white/80 dark:border-emerald-900/30 dark:bg-slate-900/50">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Remaining Funds
            </CardTitle>
            <AddFundsDialog />
          </CardHeader>
          <CardContent>
            <p
              className={`min-w-0 wrap-break-word text-xl font-bold sm:text-2xl ${remainingFunds >= 0
                  ? "text-emerald-700 dark:text-emerald-400"
                  : "text-red-600 dark:text-red-400"
                }`}
            >
              {formatCurrency(remainingFunds)}
            </p>
          </CardContent>
        </Card>
        <Card className="border-slate-200/50 bg-white/80 dark:border-slate-800 dark:bg-slate-900/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Period Budget
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="min-w-0 break-words text-xl font-bold sm:text-2xl">{formatCurrency(totalAllocated)}</p>
          </CardContent>
        </Card>
        <Card className="border-slate-200/50 bg-white/80 dark:border-slate-800 dark:bg-slate-900/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Spent This Period
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="min-w-0 break-words text-xl font-bold sm:text-2xl">{formatCurrency(totalSpent)}</p>
          </CardContent>
        </Card>
      </div>

      {overBudget.length > 0 && (
        <Card className="border-amber-200/50 bg-amber-50/50 dark:border-amber-900/30 dark:bg-amber-950/20">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-medium text-amber-800 dark:text-amber-200">
              <AlertCircle className="size-4" />
              Over Budget
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {overBudget.map((cat) => (
                <Badge
                  key={cat.categoryId}
                  variant="secondary"
                  className="bg-amber-200/80 text-amber-900 dark:bg-amber-900/50 dark:text-amber-100"
                >
                  {cat.categoryName}: {formatCurrency(-cat.remaining)} over
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <div className="space-y-4 sm:space-y-6">
        <Card className="bg-white/80 dark:bg-slate-900/50">
          <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle>Recent Transactions</CardTitle>
            <Button variant="outline" asChild>
              <Link href="/transactions">
                View all
                <ArrowRight className="size-4" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {recentTransactions.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-300 py-12 text-center dark:border-slate-700">
                <p className="text-muted-foreground mb-4">
                  No transactions yet.
                </p>
                <AddTransactionDialog categories={categories} />
              </div>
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
                    }}
                    categories={categories}
                  />
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="bg-white/80 dark:bg-slate-900/50">
          <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle>Budget by Category</CardTitle>
            <Button variant="outline" asChild>
              <Link href="/budget">
                View all
                <ArrowRight className="size-4" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {spendingByCategory.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">
                No budget categories yet.{" "}
                <Link href="/budget" className="text-emerald-600 hover:underline">
                  Create your budget
                </Link>
              </p>
            ) : (
              <>
                {/* Mobile: Budget breakdown list */}
                <div className="sm:hidden">
                  <BudgetBreakdownList data={spendingByCategory} />
                </div>
                {/* Desktop: Pie chart */}
                <div className="hidden sm:block">
                  <BudgetPieChart data={spendingByCategory} />
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
