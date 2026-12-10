"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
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
import { Coins, Loader2 } from "lucide-react";
import { createIncomeTransaction, type FundSource } from "@/lib/db/actions";
import { FUND_SOURCES, FUND_SOURCE_LABELS } from "@/lib/constants";
import { FUND_SOURCE_LOOK } from "@/components/fun";
import { celebrate } from "@/components/celebrate";
import { cn } from "@/lib/utils";

export function AddFundsDialog({
  variant = "default",
}: {
  /** "hero" renders a white button for use on the purple gradient card. */
  variant?: "default" | "hero";
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [description, setDescription] = useState("");
  const [source, setSource] = useState<FundSource>("bank");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!amount || parseFloat(amount) <= 0) return;
    startTransition(async () => {
      await createIncomeTransaction({
        amount,
        date,
        description: description.trim() || undefined,
        source,
      });
      setAmount("");
      setDate(new Date().toISOString().split("T")[0]);
      setDescription("");
      setSource("bank");
      setOpen(false);
      celebrate();
      router.refresh();
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant={variant === "hero" ? "secondary" : "outline"}
          className={cn(
            variant === "hero" &&
              "bg-white text-violet-700 shadow-lg shadow-violet-900/20 hover:bg-white/90 dark:bg-white dark:text-violet-700"
          )}
        >
          <Coins className="size-4" />
          Add funds
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Add funds</DialogTitle>
            <DialogDescription>
              Add money to your budget for this period. This increases your
              available funds.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label id="funds-source-label">Where is it?</Label>
              <div
                role="radiogroup"
                aria-labelledby="funds-source-label"
                className="grid grid-cols-3 gap-2"
              >
                {FUND_SOURCES.map((s) => {
                  const look = FUND_SOURCE_LOOK[s];
                  const Icon = look.icon;
                  const selected = source === s;
                  return (
                    <button
                      key={s}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setSource(s)}
                      className={cn(
                        "flex flex-col items-center gap-1.5 rounded-2xl border-2 px-2 py-3 text-sm font-semibold transition-all active:scale-95",
                        selected
                          ? "border-primary bg-accent shadow-md shadow-violet-500/15"
                          : "border-transparent bg-muted/60 text-muted-foreground hover:bg-muted"
                      )}
                    >
                      <span
                        className={cn(
                          "flex size-9 items-center justify-center rounded-xl transition-transform",
                          look.bubble,
                          selected && "scale-110 -rotate-6"
                        )}
                      >
                        <Icon className="size-4" />
                      </span>
                      {FUND_SOURCE_LABELS[s]}
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-muted-foreground">
                {FUND_SOURCE_LOOK[source].hint}
              </p>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="funds-amount">Amount</Label>
              <Input
                id="funds-amount"
                type="number"
                step="0.01"
                min="0.01"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="funds-date">Date</Label>
              <Input
                id="funds-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="funds-description">Description (optional)</Label>
              <Input
                id="funds-description"
                placeholder="e.g. Cash deposit, freelance"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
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
            <Button type="submit" disabled={isPending || !amount}>
              {isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Adding...
                </>
              ) : (
                <>
                  <Coins className="size-4" />
                  Add funds
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
