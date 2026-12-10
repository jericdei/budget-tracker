"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Trash2 } from "lucide-react";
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
      <div className="flex flex-col gap-2 rounded-lg border border-slate-200 px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-4 dark:border-slate-800">
        <div className="min-w-0">
          <p className="truncate font-medium">
            {transaction.description || "Funds added"}
          </p>
          <p className="text-xs text-muted-foreground sm:text-sm">
            {formatDateTime(transaction.date)}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span className="font-semibold text-emerald-600 dark:text-emerald-400">
            +{formatCurrency(transaction.amount)}
          </span>
          <Button
            variant="ghost"
            size="icon"
            className="text-destructive hover:bg-destructive/10 hover:text-destructive shrink-0"
            onClick={() => setShowDelete(true)}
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
