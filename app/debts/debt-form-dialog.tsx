"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Plus } from "lucide-react";
import { createDebt, updateDebt } from "@/lib/db/debts";

type DebtFields = {
  id: string;
  name: string;
  lender: string | null;
  originalAmount: number;
  dueDay: number | null;
  notes: string | null;
};

/** Add a debt, or edit one when `debt` is given (then controlled via open/onOpenChange). */
export function DebtFormDialog({
  debt,
  open: controlledOpen,
  onOpenChange,
}: {
  debt?: DebtFields;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const isEdit = !!debt;
  const [isPending, startTransition] = useTransition();
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;
  const setOpen = onOpenChange ?? setInternalOpen;

  const [name, setName] = useState(debt?.name ?? "");
  const [lender, setLender] = useState(debt?.lender ?? "");
  const [amount, setAmount] = useState(debt ? String(debt.originalAmount) : "");
  const [dueDay, setDueDay] = useState(debt?.dueDay ? String(debt.dueDay) : "");
  const [notes, setNotes] = useState(debt?.notes ?? "");

  function handleOpenChange(next: boolean) {
    if (next) {
      setName(debt?.name ?? "");
      setLender(debt?.lender ?? "");
      setAmount(debt ? String(debt.originalAmount) : "");
      setDueDay(debt?.dueDay ? String(debt.dueDay) : "");
      setNotes(debt?.notes ?? "");
    }
    setOpen(next);
  }

  const day = dueDay ? parseInt(dueDay, 10) : null;
  const dayValid = day === null || (day >= 1 && day <= 31);
  const valid = !!name.trim() && !!amount && parseFloat(amount) > 0 && dayValid;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!valid) return;
    const data = {
      name: name.trim(),
      lender: lender.trim() || undefined,
      originalAmount: amount,
      dueDay: day,
      notes: notes.trim() || undefined,
    };
    startTransition(async () => {
      if (debt) await updateDebt(debt.id, data);
      else await createDebt(data);
      setOpen(false);
    });
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      {!isEdit && (
        <DialogTrigger asChild>
          <Button>
            <Plus className="size-4" />
            Add debt
          </Button>
        </DialogTrigger>
      )}
      <DialogContent>
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>{isEdit ? "Edit debt" : "Add a debt"}</DialogTitle>
            <DialogDescription>
              {isEdit
                ? "Update the details. Payments you've logged stay as they are."
                : "Track something you owe and chip away at it with payments."}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="debt-name">Name</Label>
              <Input
                id="debt-name"
                placeholder="e.g. PC installment, Credit card"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="debt-lender">Owed to (optional)</Label>
              <Input
                id="debt-lender"
                placeholder="e.g. AmEx, Mom"
                value={lender}
                onChange={(e) => setLender(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-2">
                <Label htmlFor="debt-amount">Total amount</Label>
                <Input
                  id="debt-amount"
                  type="number"
                  step="0.01"
                  min="0.01"
                  placeholder="0.00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="debt-due">Due day (optional)</Label>
                <Input
                  id="debt-due"
                  type="number"
                  min="1"
                  max="31"
                  placeholder="e.g. 15"
                  value={dueDay}
                  onChange={(e) => setDueDay(e.target.value)}
                />
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="debt-notes">Notes (optional)</Label>
              <Input
                id="debt-notes"
                placeholder="e.g. 12 months, 0% interest"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isPending || !valid}>
              {isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Saving...
                </>
              ) : isEdit ? (
                "Save changes"
              ) : (
                "Add debt"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
