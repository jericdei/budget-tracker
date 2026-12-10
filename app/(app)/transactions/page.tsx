import {
  getTransactions,
  getIncomeTransactions,
  getBudgetCategories,
  getCurrentPeriodLabel,
} from "@/lib/db/actions";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { AddTransactionDialog } from "./add-transaction-dialog";
import { AddFundsDialog } from "@/components/add-funds-dialog";
import { TransactionRow } from "./transaction-row";
import { IncomeTransactionRow } from "@/components/income-transaction-row";
import { formatCurrency } from "@/lib/format";
import { getCardOptions } from "@/lib/db/cards";
import { EmptyState, PageHeader, cardClass } from "@/components/fun";
import { ArrowDownLeft, ArrowUpRight, Coins, Receipt } from "lucide-react";

export default async function TransactionsPage() {
  const [transactions, incomeTransactions, categories, periodLabel, cards] = await Promise.all([
    getTransactions(),
    getIncomeTransactions(),
    getBudgetCategories(),
    getCurrentPeriodLabel(),
    getCardOptions(),
  ]);

  const totalSpent = transactions.reduce(
    (acc, t) => acc + Number(t.amount),
    0
  );
  const totalIncome = incomeTransactions.reduce(
    (acc, t) => acc + Number(t.amount),
    0
  );

  return (
    <div className="space-y-6 sm:space-y-8">
      <PageHeader
        icon={Receipt}
        title="Transactions"
        subtitle={`${periodLabel} · Every expense auto-deducts from its budget`}
        actions={
          <>
            <AddTransactionDialog categories={categories} cards={cards} />
            <AddFundsDialog />
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        <div className="flex min-w-0 animate-in flex-col gap-2 rounded-3xl border border-violet-100 bg-card/90 p-4 shadow-sm fade-in slide-in-from-bottom-2 sm:flex-row sm:items-center sm:gap-3 duration-500 dark:border-white/10">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300">
            <ArrowDownLeft className="size-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-muted-foreground">Money in</p>
            <p className="font-display text-base font-semibold break-words tabular-nums text-emerald-600 sm:text-xl dark:text-emerald-400">
              +{formatCurrency(totalIncome)}
            </p>
          </div>
        </div>
        <div className="flex min-w-0 animate-in flex-col gap-2 rounded-3xl border border-violet-100 bg-card/90 p-4 shadow-sm fade-in slide-in-from-bottom-2 sm:flex-row sm:items-center sm:gap-3 duration-700 dark:border-white/10">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-pink-100 text-pink-600 dark:bg-pink-500/15 dark:text-pink-300">
            <ArrowUpRight className="size-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-muted-foreground">Money out</p>
            <p className="font-display text-base font-semibold break-words tabular-nums text-rose-600 sm:text-xl dark:text-rose-400">
              -{formatCurrency(totalSpent)}
            </p>
          </div>
        </div>
      </div>

      <Card className={cardClass}>
        <CardHeader>
          <CardTitle className="text-xl">Spending</CardTitle>
          <CardDescription>
            Each transaction deducts from its budget category automatically.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {transactions.length === 0 ? (
            <EmptyState
              icon={Receipt}
              title="No spending yet this period"
              description="Nice and quiet! Log an expense when you make one."
              action={<AddTransactionDialog categories={categories} cards={cards} />}
            />
          ) : (
            <div className="space-y-2">
              {transactions.map((txn) => (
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
        <CardHeader>
          <CardTitle className="text-xl">Funds added</CardTitle>
          <CardDescription>
            Income that increases your available funds this period.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {incomeTransactions.length === 0 ? (
            <EmptyState
              icon={Coins}
              title="No funds added yet"
              description="Got paid? Add it here to fill up your budget."
              action={<AddFundsDialog />}
            />
          ) : (
            <div className="space-y-2">
              {incomeTransactions.map((txn) => (
                <IncomeTransactionRow
                  key={txn.id}
                  transaction={{
                    id: txn.id,
                    amount: Number(txn.amount),
                    date: txn.date,
                    description: txn.description,
                    source: txn.source,
                  }}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
