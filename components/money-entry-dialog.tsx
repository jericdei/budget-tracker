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
import { Loader2 } from "lucide-react";
import { formatCurrency, todayInputValue } from "@/lib/format";

const NO_CATEGORY = "none";

export type MoneyEntryValues = {
  amount: string;
  date: string;
  note?: string;
  budgetCategoryId?: string;
};

/**
 * Amount + date + note form, with an optional "also log as a budget expense" picker.
 * Used for debt payments and savings deposits/withdrawals.
 */
export function MoneyEntryDialog({
  open,
  onOpenChange,
  title,
  description,
  submitLabel,
  max,
  defaultAmount,
  categories,
  categoryRequired = false,
  defaultCategoryId,
  notePlaceholder = "e.g. December installment",
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  submitLabel: string;
  /** Upper limit for the amount, e.g. the remaining balance. */
  max?: number;
  /** Pre-filled amount. Mount the dialog only while open so it's fresh each time. */
  defaultAmount?: number;
  /** When given, shows the budget category picker. */
  categories?: { id: string; name: string }[];
  /** The entry must go under a category (no "Don't log it" option). */
  categoryRequired?: boolean;
  defaultCategoryId?: string | null;
  notePlaceholder?: string;
  onSubmit: (values: MoneyEntryValues) => Promise<void>;
}) {
  const [isPending, startTransition] = useTransition();
  const initialAmount = defaultAmount ? defaultAmount.toFixed(2) : "";
  const [amount, setAmount] = useState(initialAmount);
  const [date, setDate] = useState(todayInputValue);
  const [note, setNote] = useState("");
  const initialCategory = defaultCategoryId ?? NO_CATEGORY;
  const [categoryId, setCategoryId] = useState(initialCategory);
  const [error, setError] = useState<string | null>(null);

  const value = parseFloat(amount);
  const tooMuch = max !== undefined && value > max + 0.001;
  const valid =
    !!amount &&
    value > 0 &&
    !tooMuch &&
    !!date &&
    (!categoryRequired || categoryId !== NO_CATEGORY);

  function reset() {
    setAmount(initialAmount);
    setDate(todayInputValue());
    setNote("");
    setCategoryId(initialCategory);
    setError(null);
  }

  function handleOpenChange(next: boolean) {
    if (!next) reset();
    onOpenChange(next);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!valid) return;
    startTransition(async () => {
      try {
        await onSubmit({
          amount,
          date,
          note: note.trim() || undefined,
          budgetCategoryId: categoryId === NO_CATEGORY ? undefined : categoryId,
        });
        handleOpenChange(false);
      } catch {
        setError("Something went wrong. Please try again.");
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="entry-amount">Amount</Label>
              <Input
                id="entry-amount"
                type="number"
                step="0.01"
                min="0.01"
                max={max}
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                autoFocus
              />
              {max !== undefined && (
                <div className="flex items-center justify-between text-xs">
                  <span className={tooMuch ? "text-destructive" : "text-muted-foreground"}>
                    {tooMuch ? "That's more than " : "Up to "}
                    {formatCurrency(max)}
                  </span>
                  <button
                    type="button"
                    className="font-semibold text-primary hover:underline"
                    onClick={() => setAmount(max.toFixed(2))}
                  >
                    Use full amount
                  </button>
                </div>
              )}
            </div>
            <div className="grid gap-2">
              <Label htmlFor="entry-date">Date</Label>
              <Input
                id="entry-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="entry-note">Note (optional)</Label>
              <Input
                id="entry-note"
                placeholder={notePlaceholder}
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>
            {categories && categories.length > 0 && (
              <div className="grid gap-2">
                <Label htmlFor="entry-category">
                  {categoryRequired ? "Budget category" : "Also log as a budget expense"}
                </Label>
                <Select
                  value={categoryRequired && categoryId === NO_CATEGORY ? "" : categoryId}
                  onValueChange={setCategoryId}
                >
                  <SelectTrigger id="entry-category">
                    <SelectValue placeholder="Pick a category" />
                  </SelectTrigger>
                  <SelectContent>
                    {!categoryRequired && (
                      <SelectItem value={NO_CATEGORY}>Don&apos;t log it</SelectItem>
                    )}
                    {categories.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  {categoryRequired
                    ? "This charge is deducted from that category's budget."
                    : "Pick a category to deduct this from your budget too."}
                </p>
              </div>
            )}
            {error && <p className="text-sm text-destructive">{error}</p>}
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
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
              ) : (
                submitLabel
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
