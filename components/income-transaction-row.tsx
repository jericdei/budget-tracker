"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Trash2 } from "lucide-react";
import { FUND_SOURCE_LOOK, rowClass } from "@/components/fun";
import {
  deleteIncomeTransaction,
  updateIncomeTransactionSource,
  type FundSource,
} from "@/lib/db/actions";
import { FUND_SOURCES, FUND_SOURCE_LABELS } from "@/lib/constants";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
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
    source: FundSource;
  };
}) {
  const router = useRouter();
  const [showDelete, setShowDelete] = useState(false);
  const [isPending, startTransition] = useTransition();
  const look = FUND_SOURCE_LOOK[transaction.source];
  const SourceIcon = look.icon;

  function changeSource(source: string) {
    startTransition(async () => {
      await updateIncomeTransactionSource(transaction.id, source as FundSource);
    });
  }

  async function handleDelete() {
    await deleteIncomeTransaction(transaction.id);
    router.refresh();
  }

  return (
    <>
      <div className={rowClass}>
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <div
            className={cn(
              "flex size-11 shrink-0 items-center justify-center rounded-2xl transition-transform group-hover:scale-110 group-hover:-rotate-6",
              look.bubble
            )}
          >
            <SourceIcon className="size-5" />
          </div>
          <div className="min-w-0">
            <p className="line-clamp-2 font-semibold break-words">
              {transaction.description || "Funds added"}
            </p>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
              <Select
                value={transaction.source}
                onValueChange={changeSource}
                disabled={isPending}
              >
                <SelectTrigger
                  size="sm"
                  aria-label="Fund source"
                  className="h-6 gap-1 rounded-full border-none bg-secondary px-2 py-0 text-xs font-semibold text-secondary-foreground shadow-none [&_svg]:size-3"
                >
                  <SelectValue>{FUND_SOURCE_LABELS[transaction.source]}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {FUND_SOURCES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {FUND_SOURCE_LABELS[s]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <span>{formatDateTime(transaction.date)}</span>
            </div>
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
