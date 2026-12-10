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
import { CalendarRange, Loader2, Repeat, type LucideIcon } from "lucide-react";
import { createCardPlan, updateCardPlan, type CardPlanSummary } from "@/lib/db/cards";
import { formatCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";

type Kind = "installment" | "subscription";

const KINDS: { value: Kind; label: string; hint: string; icon: LucideIcon }[] = [
  { value: "installment", label: "Installment", hint: "Fixed number of months", icon: CalendarRange },
  { value: "subscription", label: "Subscription", hint: "Monthly until you cancel", icon: Repeat },
];

const NO_CATEGORY = "none";

/** Add an installment/subscription to a card, or edit one when `plan` is given. */
export function PlanFormDialog({
  cardId,
  cardName,
  categories,
  plan,
  open,
  onOpenChange,
}: {
  cardId: string;
  cardName: string;
  categories: { id: string; name: string }[];
  plan?: CardPlanSummary;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [isPending, startTransition] = useTransition();
  const [kind, setKind] = useState<Kind>(plan?.kind ?? "installment");
  const [name, setName] = useState(plan?.name ?? "");
  const [monthly, setMonthly] = useState(plan ? String(plan.monthlyAmount) : "");
  const [months, setMonths] = useState(plan?.totalMonths ? String(plan.totalMonths) : "");
  const [paidBefore, setPaidBefore] = useState(plan?.paidBefore ? String(plan.paidBefore) : "");
  const [categoryId, setCategoryId] = useState(plan?.budgetCategoryId ?? NO_CATEGORY);
  const [error, setError] = useState<string | null>(null);

  const monthlyValue = parseFloat(monthly);
  const monthsValue = months === "" ? null : parseInt(months, 10);
  const paidValue = paidBefore === "" ? 0 : parseInt(paidBefore, 10);
  const needsMonths = kind === "installment";

  const valid =
    !!name.trim() &&
    monthlyValue > 0 &&
    (needsMonths ? monthsValue !== null && monthsValue >= 1 : monthsValue === null || monthsValue >= 1) &&
    paidValue >= 0 &&
    (monthsValue === null || paidValue <= monthsValue);

  const total = monthsValue && monthlyValue > 0 ? monthsValue * monthlyValue : null;
  const left = monthsValue !== null && monthlyValue > 0 ? Math.max(0, monthsValue - paidValue) : null;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!valid) return;
    startTransition(async () => {
      try {
        const data = {
          cardId,
          name: name.trim(),
          kind,
          monthlyAmount: monthly,
          totalMonths: monthsValue,
          paidBefore: paidValue,
          budgetCategoryId: categoryId === NO_CATEGORY ? null : categoryId,
        };
        if (plan) await updateCardPlan(plan.id, data);
        else await createCardPlan(data);
        onOpenChange(false);
      } catch {
        setError("Something went wrong. Please try again.");
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>{plan ? "Edit" : "Add"} installment or subscription</DialogTitle>
            <DialogDescription>
              A fixed monthly charge on {cardName}. Log each month&apos;s charge to see how
              many are left.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Kind">
              {KINDS.map((k) => {
                const selected = kind === k.value;
                return (
                  <button
                    key={k.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setKind(k.value)}
                    className={cn(
                      "flex min-w-0 flex-col items-start gap-1 rounded-2xl border-2 p-3 text-left transition-colors",
                      selected
                        ? "border-primary bg-primary/10"
                        : "border-transparent bg-muted/60 hover:bg-muted"
                    )}
                  >
                    <k.icon className={cn("size-5", selected ? "text-primary" : "text-muted-foreground")} />
                    <span className="text-sm font-semibold">{k.label}</span>
                    <span className="text-xs text-muted-foreground">{k.hint}</span>
                  </button>
                );
              })}
            </div>

            <div className="grid gap-2">
              <Label htmlFor="plan-name">Name</Label>
              <Input
                id="plan-name"
                placeholder={kind === "installment" ? "e.g. iPhone 0% for 12 months" : "e.g. Netflix"}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-2">
                <Label htmlFor="plan-monthly">Per month</Label>
                <Input
                  id="plan-monthly"
                  type="number"
                  step="0.01"
                  min="0.01"
                  placeholder="0.00"
                  value={monthly}
                  onChange={(e) => setMonthly(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="plan-months">
                  {needsMonths ? "Number of months" : "Months (optional)"}
                </Label>
                <Input
                  id="plan-months"
                  type="number"
                  min="1"
                  step="1"
                  placeholder={needsMonths ? "e.g. 12" : "Until cancelled"}
                  value={months}
                  onChange={(e) => setMonths(e.target.value)}
                />
              </div>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="plan-paid">Months already charged (optional)</Label>
              <Input
                id="plan-paid"
                type="number"
                min="0"
                step="1"
                placeholder="0"
                value={paidBefore}
                onChange={(e) => setPaidBefore(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                {monthsValue !== null && paidValue > monthsValue
                  ? "That's more than the number of months."
                  : "Charges that went through before you started tracking it here."}
              </p>
            </div>

            {categories.length > 0 && (
              <div className="grid gap-2">
                <Label htmlFor="plan-category">Budget category</Label>
                <Select value={categoryId} onValueChange={setCategoryId}>
                  <SelectTrigger id="plan-category">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NO_CATEGORY}>Pick when logging a charge</SelectItem>
                    {categories.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  Each month&apos;s charge is deducted from this category.
                </p>
              </div>
            )}

            {total !== null && left !== null && (
              <p className="rounded-2xl bg-muted/60 px-3 py-2 text-sm">
                {formatCurrency(total)} in total ·{" "}
                <span className="font-semibold">
                  {left === 0 ? "all charged" : `${left} month${left === 1 ? "" : "s"} (${formatCurrency(left * monthlyValue)}) left`}
                </span>
              </p>
            )}

            {error && <p className="text-sm text-destructive">{error}</p>}
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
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
              ) : plan ? (
                "Save changes"
              ) : (
                "Add"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
