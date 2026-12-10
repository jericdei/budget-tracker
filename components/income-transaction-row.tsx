"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Coins, Trash2 } from "lucide-react";
import { rowClass } from "@/components/fun";
import { deleteIncomeTransaction } from "@/lib/db/actions";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { formatCurrency, formatDateTime } from "@/lib/format";

export function IncomeTransactionRow({
  transaction,
}: {
  transaction: {
    id: string;
    amount: number;
    date: Date | string;
    description: string | null;
  };
}) {
  const router = useRouter();
  const [showDelete, setShowDelete] = useState(false);

  async function handleDelete() {
    await deleteIncomeTransaction(transaction.id);
    router.refresh();
  }

  return (
    <>
      <div className={rowClass}>
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600 transition-transform group-hover:scale-110 group-hover:-rotate-6 dark:bg-emerald-500/15 dark:text-emerald-300">
            <Coins className="size-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate font-semibold">
              {transaction.description || "Funds added"}
            </p>
            <p className="text-xs text-muted-foreground">
              {formatDateTime(transaction.date)}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center justify-between gap-2 sm:justify-end">
          <span className="font-display text-lg font-semibold text-emerald-600 dark:text-emerald-400">
            +{formatCurrency(transaction.amount)}
          </span>
          <Button
            variant="ghost"
            size="icon"
            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
            onClick={() => setShowDelete(true)}
            aria-label="Delete income entry"
          >
            <Trash2 className="size-4" />
          </Button>
        </div>
      </div>

      <ConfirmDialog
        open={showDelete}
        onOpenChange={setShowDelete}
        title="Delete income entry"
        description={
          <>
            Remove this {formatCurrency(transaction.amount)} from your funds?
            This will reduce your available funds for this period.
          </>
        }
        onConfirm={handleDelete}
        confirmLabel="Delete"
        loadingLabel="Deleting..."
      />
    </>
  );
}
