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
import { createEnvelope, updateEnvelope } from "@/lib/db/savings";

const QUICK_GOALS = [5000, 10000, 25000, 50000];

/** Create an envelope, or edit one when `envelope` is given (then controlled). */
export function EnvelopeFormDialog({
  envelope,
  open: controlledOpen,
  onOpenChange,
}: {
  envelope?: { id: string; name: string; goalAmount: number | null };
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const isEdit = !!envelope;
  const [isPending, startTransition] = useTransition();
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;
  const setOpen = onOpenChange ?? setInternalOpen;

  const [name, setName] = useState(envelope?.name ?? "");
  const [goal, setGoal] = useState(envelope?.goalAmount ? String(envelope.goalAmount) : "");

  function handleOpenChange(next: boolean) {
    if (next) {
      setName(envelope?.name ?? "");
      setGoal(envelope?.goalAmount ? String(envelope.goalAmount) : "");
    }
    setOpen(next);
  }

  const valid = !!name.trim() && (goal === "" || parseFloat(goal) > 0);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!valid) return;
    const data = { name: name.trim(), goalAmount: goal || null };
    startTransition(async () => {
      if (envelope) await updateEnvelope(envelope.id, data);
      else await createEnvelope(data);
      setOpen(false);
    });
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      {!isEdit && (
        <DialogTrigger asChild>
          <Button>
            <Plus className="size-4" />
            New envelope
          </Button>
        </DialogTrigger>
      )}
      <DialogContent>
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>{isEdit ? "Edit envelope" : "New savings envelope"}</DialogTitle>
            <DialogDescription>
              Give it a name, and a target to save up to if you have one.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="env-name">Name</Label>
              <Input
                id="env-name"
                placeholder="e.g. Emergency fund, Japan trip"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="env-goal">Target amount (optional)</Label>
              <Input
                id="env-goal"
                type="number"
                step="0.01"
                min="0.01"
                placeholder="No target"
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
              />
              <div className="flex flex-wrap gap-1.5">
                {QUICK_GOALS.map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGoal(String(g))}
                    className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-secondary-foreground transition-transform hover:scale-105 active:scale-95"
                  >
                    ₱{g.toLocaleString()}
                  </button>
                ))}
              </div>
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
                "Create envelope"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
