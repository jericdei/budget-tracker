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
import { CreditCard, Loader2 } from "lucide-react";
import { createCreditCard, updateCreditCard } from "@/lib/db/cards";

type CardFields = {
  id: string;
  name: string;
  dueDay: number;
  monthlyLimit: number;
  openingBalance: number;
};

/** Add a credit card, or edit one when `card` is given (then controlled). */
export function CardFormDialog({
  card,
  open: controlledOpen,
  onOpenChange,
}: {
  card?: CardFields;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const isEdit = !!card;
  const [isPending, startTransition] = useTransition();
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;
  const setOpen = onOpenChange ?? setInternalOpen;

  const [name, setName] = useState(card?.name ?? "");
  const [dueDay, setDueDay] = useState(card ? String(card.dueDay) : "");
  const [limit, setLimit] = useState(card ? String(card.monthlyLimit) : "");
  const [opening, setOpening] = useState(card?.openingBalance ? String(card.openingBalance) : "");

  function handleOpenChange(next: boolean) {
    if (next) {
      setName(card?.name ?? "");
      setDueDay(card ? String(card.dueDay) : "");
      setLimit(card ? String(card.monthlyLimit) : "");
      setOpening(card?.openingBalance ? String(card.openingBalance) : "");
    }
    setOpen(next);
  }

  const day = parseInt(dueDay, 10);
  const valid =
    !!name.trim() &&
    day >= 1 &&
    day <= 31 &&
    !!limit &&
    parseFloat(limit) > 0 &&
    (opening === "" || parseFloat(opening) >= 0);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!valid) return;
    const data = {
      name: name.trim(),
      dueDay: day,
      monthlyLimit: limit,
      openingBalance: opening || "0",
    };
    startTransition(async () => {
      if (card) await updateCreditCard(card.id, data);
      else await createCreditCard(data);
      setOpen(false);
    });
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      {!isEdit && (
        <DialogTrigger asChild>
          <Button variant="outline">
            <CreditCard className="size-4" />
            Add card
          </Button>
        </DialogTrigger>
      )}
      <DialogContent>
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>{isEdit ? "Edit card" : "Add a credit card"}</DialogTitle>
            <DialogDescription>
              Pick this card as &quot;Paid with&quot; when adding a transaction to track
              what you owe on it.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="card-name">Card name</Label>
              <Input
                id="card-name"
                placeholder="e.g. BPI Gold, AmEx"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-2">
                <Label htmlFor="card-due">Due day</Label>
                <Input
                  id="card-due"
                  type="number"
                  min="1"
                  max="31"
                  placeholder="e.g. 15"
                  value={dueDay}
                  onChange={(e) => setDueDay(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="card-limit">Limit per month</Label>
                <Input
                  id="card-limit"
                  type="number"
                  step="0.01"
                  min="0.01"
                  placeholder="0.00"
                  value={limit}
                  onChange={(e) => setLimit(e.target.value)}
                />
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="card-opening">Current balance (optional)</Label>
              <Input
                id="card-opening"
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                value={opening}
                onChange={(e) => setOpening(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                What you already owe on this card from before you started tracking.
              </p>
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
                "Add card"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
