"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { CreditCard, Pencil, Trash2 } from "lucide-react";
import type { CardOption } from "@/components/paid-with-select";
import { CategoryIcon, rowClass } from "@/components/fun";
import { deleteTransaction } from "@/lib/db/actions";
import { formatCurrency, formatDateTime } from "@/lib/format";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { EditTransactionDialog } from "@/app/(app)/transactions/edit-transaction-dialog";
import type { BudgetCategory } from "@/lib/db/schema";

export function TransactionRow({
  transaction,
  categories,
  cards,
}: {
  transaction: {
    id: string;
    amount: number;
    date: Date | string;
    description: string | null;
    categoryId: string;
    categoryName: string;
    categoryType: string;
    imageData: string | null;
    imageType: string | null;
    creditCardId?: string | null;
    creditCardName?: string | null;
  };
  categories?: BudgetCategory[];
  cards?: CardOption[];
}) {
  const router = useRouter();
  const [showDelete, setShowDelete] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [showImage, setShowImage] = useState(false);

  const imageSrc =
    transaction.imageData && transaction.imageType
      ? `data:${transaction.imageType};base64,${transaction.imageData}`
      : null;

  async function handleDelete() {
    await deleteTransaction(transaction.id);
    router.refresh();
  }

  return (
    <>
      <div className={rowClass}>
        <div className="flex min-w-0 flex-1 items-center gap-3">
          {imageSrc ? (
            <button
              type="button"
              onClick={() => setShowImage(true)}
              className="size-11 shrink-0 overflow-hidden rounded-2xl ring-2 ring-violet-200 transition-transform hover:scale-110 hover:-rotate-3 dark:ring-violet-500/30"
              aria-label="View receipt"
            >
              <img
                src={imageSrc}
                alt="Receipt"
                className="h-full w-full object-cover"
              />
            </button>
          ) : (
            <CategoryIcon
              name={transaction.categoryName}
              type={transaction.categoryType}
            />
          )}
          <div className="min-w-0">
            <p className="line-clamp-2 font-semibold break-words">
              {transaction.description || transaction.categoryName}
            </p>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
              <span className="rounded-full bg-secondary px-2 py-0.5 font-semibold text-secondary-foreground">
                {transaction.categoryName}
              </span>
              {transaction.creditCardName && (
                <span className="flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 font-semibold text-amber-700 dark:bg-amber-500/20 dark:text-amber-300">
                  <CreditCard className="size-3" />
                  {transaction.creditCardName}
                </span>
              )}
              <span>{formatDateTime(transaction.date)}</span>
            </div>
          </div>
        </div>
        <div className="flex shrink-0 items-center justify-between gap-2 sm:justify-end">
          <span className="font-display text-lg font-semibold text-rose-600 dark:text-rose-400">
            -{formatCurrency(transaction.amount)}
          </span>
          <div className="flex gap-1">
            {categories && categories.length > 0 && (
              <Button
                variant="ghost"
                size="icon"
                className="text-muted-foreground hover:text-foreground"
                onClick={() => setShowEdit(true)}
                aria-label="Edit transaction"
              >
                <Pencil className="size-4" />
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              className="text-destructive hover:bg-destructive/10 hover:text-destructive"
              onClick={() => setShowDelete(true)}
              aria-label="Delete transaction"
            >
              <Trash2 className="size-4" />
            </Button>
          </div>
        </div>
      </div>

      {categories && categories.length > 0 && (
        <EditTransactionDialog
          transaction={{
            id: transaction.id,
            amount: transaction.amount,
            date: transaction.date,
            description: transaction.description,
            categoryId: transaction.categoryId,
            imageData: transaction.imageData,
            imageType: transaction.imageType,
            creditCardId: transaction.creditCardId ?? null,
          }}
          categories={categories}
          cards={cards}
          open={showEdit}
          onOpenChange={setShowEdit}
        />
      )}

      {showImage && imageSrc && (
        <Dialog open={showImage} onOpenChange={setShowImage}>
          <DialogContent className="max-w-[95vw] sm:max-w-lg">
            <DialogTitle className="sr-only">Receipt image</DialogTitle>
            <img
              src={imageSrc}
              alt="Receipt"
              className="w-full rounded-lg object-contain"
            />
          </DialogContent>
        </Dialog>
      )}

      <ConfirmDialog
        open={showDelete}
        onOpenChange={setShowDelete}
        title="Delete transaction"
        description={
          <>
            Are you sure you want to delete this transaction of{" "}
            {formatCurrency(transaction.amount)}? The amount will be restored to
            the budget category.
          </>
        }
        onConfirm={handleDelete}
        confirmLabel="Delete"
        loadingLabel="Deleting..."
      />
    </>
  );
}
