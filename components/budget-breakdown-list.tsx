import { formatCurrency } from "@/lib/format";
import { CategoryIcon, FunProgress } from "@/components/fun";

type CategorySpending = {
  categoryId: string;
  categoryName: string;
  categoryType: string;
  allocatedAmount: number;
  spent: number;
  remaining: number;
};

export function BudgetBreakdownList({
  data,
}: {
  data: CategorySpending[];
}) {
  const filtered = data.filter((d) => d.allocatedAmount > 0);

  if (filtered.length === 0) {
    return null;
  }

  return (
    <div className="space-y-3">
      {filtered.map((cat) => (
        <div key={cat.categoryId} className="group flex items-center gap-3">
          <CategoryIcon name={cat.categoryName} type={cat.categoryType} className="size-10" />
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex items-baseline justify-between gap-2">
              <p className="truncate text-sm font-semibold">{cat.categoryName}</p>
              <span
                className={`shrink-0 text-xs font-medium ${
                  cat.remaining < 0
                    ? "text-rose-600 dark:text-rose-400"
                    : "text-muted-foreground"
                }`}
              >
                {cat.remaining < 0
                  ? `${formatCurrency(-cat.remaining)} over`
                  : `${formatCurrency(cat.remaining)} left`}
              </span>
            </div>
            <FunProgress spent={cat.spent} total={cat.allocatedAmount} />
          </div>
        </div>
      ))}
    </div>
  );
}
