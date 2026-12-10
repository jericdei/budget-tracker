"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CategoryIcon, FunProgress, rowClass } from "@/components/fun";
import { cn } from "@/lib/utils";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Loader2, Pencil, Trash2 } from "lucide-react";
import { deleteBudgetCategory, updateBudgetCategory } from "@/lib/db/actions";
import { BUDGET_TYPE_LABELS, SELECTABLE_BUDGET_TYPES } from "@/lib/constants";
import { formatCurrency } from "@/lib/format";

export function BudgetCategoryRow({
  category,
  spent,
  remaining,
}: {
  category: {
    id: string;
    name: string;
    type: string;
    allocatedAmount: number;
  };
  spent: number;
  remaining: number;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [showDelete, setShowDelete] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [editName, setEditName] = useState(category.name);
  const [editType, setEditType] = useState(category.type);
  const [editAmount, setEditAmount] = useState(
    category.allocatedAmount.toString()
  );

  function openEdit() {
    setEditName(category.name);
    setEditType(category.type);
    setEditAmount(category.allocatedAmount.toString());
    setShowEdit(true);
  }

  function handleEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editName.trim() || !editAmount || parseFloat(editAmount) < 0) return;
    startTransition(async () => {
      await updateBudgetCategory(category.id, {
        name: editName.trim(),
        type: editType,
        allocatedAmount: editAmount,
      });
      setShowEdit(false);
      router.refresh();
    });
  }

  async function handleDelete() {
    await deleteBudgetCategory(category.id);
    router.refresh();
  }

  const isDebt = category.type === "debt";

  const usedPct =
    category.allocatedAmount > 0
      ? Math.round((spent / category.allocatedAmount) * 100)
      : 0;

  return (
    <>
      <div className={cn(rowClass, "flex-row items-center")}>
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <CategoryIcon name={category.name} type={category.type} />
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5">
              <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                <p className="min-w-0 font-semibold break-words">{category.name}</p>
                {isDebt ? (
                  <Link
                    href="/debts"
                    className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-700 hover:underline dark:bg-amber-500/20 dark:text-amber-300"
                  >
                    Debt
                  </Link>
                ) : (
                  <span className="shrink-0 rounded-full bg-secondary px-2 py-0.5 text-[11px] font-semibold text-secondary-foreground">
                    {BUDGET_TYPE_LABELS[category.type] ?? category.type}
                  </span>
                )}
              </div>
              <span
                className={`text-xs font-medium sm:text-sm ${
                  remaining < 0 ? "text-rose-600 dark:text-rose-400" : "text-muted-foreground"
                }`}
              >
                {formatCurrency(spent)} / {formatCurrency(category.allocatedAmount)}
              </span>
            </div>
            <FunProgress spent={spent} total={category.allocatedAmount} />
            <p
              className={`text-xs font-medium ${
                remaining < 0 ? "text-rose-600 dark:text-rose-400" : "text-muted-foreground"
              }`}
            >
              {remaining < 0
                ? `${formatCurrency(-remaining)} over budget`
                : `${formatCurrency(remaining)} left · ${usedPct}% used`}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 flex-col gap-1 sm:flex-row">
          <Button
            variant="ghost"
            size="icon"
            className="text-muted-foreground hover:text-foreground"
            onClick={openEdit}
            aria-label="Edit category"
          >
            <Pencil className="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
            onClick={() => setShowDelete(true)}
            aria-label="Delete category"
          >
            <Trash2 className="size-4" />
          </Button>
        </div>
      </div>

      <Dialog open={showEdit} onOpenChange={setShowEdit}>
        <DialogContent>
          <form onSubmit={handleEdit}>
            <DialogHeader>
              <DialogTitle>Edit Budget Category</DialogTitle>
              <DialogDescription>
                Update the category name, type, or allocated amount.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="edit-name">Name</Label>
                <Input
                  id="edit-name"
                  placeholder="e.g. Groceries, Rent"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                />
              </div>
              {isDebt ? (
                <p className="rounded-2xl bg-secondary px-3 py-2 text-sm text-secondary-foreground">
                  This category tracks a debt. Change the total or lender on the{" "}
                  <Link href="/debts" className="font-semibold underline">
                    Debts page
                  </Link>
                  .
                </p>
              ) : (
              <div className="grid gap-2">
                <Label htmlFor="edit-type">Type</Label>
                <Select value={editType} onValueChange={setEditType}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SELECTABLE_BUDGET_TYPES.map(([value, label]) => (
                      <SelectItem key={value} value={value}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              )}
              <div className="grid gap-2">
                <Label htmlFor="edit-amount">Amount per period</Label>
                <Input
                  id="edit-amount"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  value={editAmount}
                  onChange={(e) => setEditAmount(e.target.value)}
                />
              </div>
            </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowEdit(false)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isPending || !editName.trim() || !editAmount}
            >
              {isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Saving...
                </>
              ) : (
                "Save Changes"
              )}
            </Button>
          </DialogFooter>
        </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={showDelete}
        onOpenChange={setShowDelete}
        title="Delete budget category"
        description={
          <>
            Are you sure you want to delete &quot;{category.name}&quot;? All
            transactions in this category will also be deleted
            {isDebt && ", and the debt will stop being tracked"}.
          </>
        }
        onConfirm={handleDelete}
        confirmLabel="Delete"
        loadingLabel="Deleting..."
      />
    </>
  );
}
