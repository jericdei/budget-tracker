"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  ChevronDown,
  Link2,
  Pencil,
  Trash2,
  Trophy,
} from "lucide-react";
import { CategoryIcon, GoalProgress } from "@/components/fun";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { MoneyEntryDialog } from "@/components/money-entry-dialog";
import { celebrate } from "@/components/celebrate";
import { EnvelopeFormDialog } from "./envelope-form-dialog";
import {
  addEnvelopeEntry,
  deleteEnvelope,
  deleteEnvelopeEntry,
  type EnvelopeWithEntries,
} from "@/lib/db/savings";
import { formatCurrency, formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

type Entry = EnvelopeWithEntries["entries"][number];

export function EnvelopeCard({
  envelope,
  categories,
}: {
  envelope: EnvelopeWithEntries;
  categories: { id: string; name: string }[];
}) {
  const [mode, setMode] = useState<"deposit" | "withdrawal" | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [entryToDelete, setEntryToDelete] = useState<Entry | null>(null);

  const { balance, goalAmount } = envelope;
  const hasGoal = goalAmount !== null;
  const reached = hasGoal && balance >= goalAmount;
  const toGo = hasGoal ? Math.max(0, goalAmount - balance) : 0;
  const pct = hasGoal && goalAmount > 0 ? Math.min(100, Math.round((balance / goalAmount) * 100)) : 0;

  return (
    <div
      className={cn(
        "group relative animate-in overflow-hidden rounded-3xl border p-4 pt-10 shadow-sm fade-in slide-in-from-bottom-2 duration-500 transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-violet-500/10 sm:p-5 sm:pt-11",
        reached
          ? "border-emerald-200 bg-gradient-to-b from-emerald-50 to-card dark:border-emerald-500/20 dark:from-emerald-500/10"
          : "border-violet-100 bg-gradient-to-b from-violet-50 to-card dark:border-white/10 dark:from-violet-500/10"
      )}
    >
      {/* Envelope flap */}
      <div
        aria-hidden
        className={cn(
          "absolute inset-x-0 top-0 h-8 transition-transform duration-300 group-hover:-translate-y-1",
          reached
            ? "bg-emerald-200/70 dark:bg-emerald-500/20"
            : "bg-violet-200/70 dark:bg-violet-500/20"
        )}
        style={{ clipPath: "polygon(0 0, 100% 0, 50% 100%)" }}
      />

      <div className="flex items-start gap-3">
        <CategoryIcon name={envelope.name} type="savings" />
        <div className="min-w-0 flex-1">
          <p className="line-clamp-2 font-display text-lg leading-tight font-semibold break-words">{envelope.name}</p>
          <p className="text-xs text-muted-foreground">
            {hasGoal ? `Target ${formatCurrency(goalAmount)}` : "No target, just saving"}
          </p>
        </div>
        <div className="flex shrink-0 gap-0.5">
          <Button
            variant="ghost"
            size="icon-sm"
            className="text-muted-foreground hover:text-foreground"
            onClick={() => setShowEdit(true)}
            aria-label="Edit envelope"
          >
            <Pencil className="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
            onClick={() => setShowDelete(true)}
            aria-label="Delete envelope"
          >
            <Trash2 className="size-4" />
          </Button>
        </div>
      </div>

      <div className="mt-4 space-y-2">
        <div className="flex items-end justify-between gap-2">
          <p
            className={cn(
              "font-display text-3xl font-semibold",
              reached && "text-emerald-600 dark:text-emerald-400"
            )}
          >
            {formatCurrency(balance)}
          </p>
          {hasGoal && <span className="pb-1 text-sm font-semibold">{pct}%</span>}
        </div>
        {hasGoal && <GoalProgress value={balance} goal={goalAmount} />}
        <p className="text-sm text-muted-foreground">
          {!hasGoal ? (
            "Saved so far. Set a target any time with the edit button."
          ) : reached ? (
            <span className="flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
              <Trophy className="size-4" /> Target reached!
            </span>
          ) : (
            <>
              <span className="font-semibold text-foreground">{formatCurrency(toGo)}</span> to go
            </>
          )}
        </p>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2">
        <Button size="sm" onClick={() => setMode("deposit")}>
          <ArrowDownToLine className="size-4" />
          Add money
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() => setMode("withdrawal")}
          disabled={balance <= 0}
        >
          <ArrowUpFromLine className="size-4" />
          Take out
        </Button>
      </div>

      {envelope.entries.length > 0 && (
        <button
          type="button"
          onClick={() => setShowHistory((v) => !v)}
          className="mt-3 flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"
          aria-expanded={showHistory}
        >
          <ChevronDown
            className={cn("size-4 transition-transform", showHistory && "rotate-180")}
          />
          History ({envelope.entries.length})
        </button>
      )}

      {showHistory && (
        <ul className="mt-2 animate-in space-y-1.5 fade-in slide-in-from-top-1">
          {envelope.entries.map((e) => {
            const isDeposit = e.kind === "deposit";
            return (
              <li
                key={e.id}
                className="flex items-center gap-3 rounded-2xl bg-card/80 px-3 py-2 text-sm"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">
                    {e.note || (isDeposit ? "Deposit" : "Withdrawal")}
                  </p>
                  <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    {formatDate(e.date)}
                    {e.transactionId && (
                      <span className="flex items-center gap-0.5" title="Also logged as a budget expense">
                        <Link2 className="size-3" /> in budget
                      </span>
                    )}
                  </p>
                </div>
                <span
                  className={cn(
                    "font-semibold",
                    isDeposit
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-rose-600 dark:text-rose-400"
                  )}
                >
                  {isDeposit ? "+" : "-"}
                  {formatCurrency(e.amount)}
                </span>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  className="text-muted-foreground hover:text-destructive"
                  onClick={() => setEntryToDelete(e)}
                  aria-label="Delete entry"
                >
                  <Trash2 />
                </Button>
              </li>
            );
          })}
        </ul>
      )}

      <MoneyEntryDialog
        open={mode === "deposit"}
        onOpenChange={(o) => !o && setMode(null)}
        title={`Add to ${envelope.name}`}
        description={
          !hasGoal
            ? "Every peso counts!"
            : reached
              ? "You've hit the target already. Extra is always welcome!"
              : `${formatCurrency(toGo)} to go until you hit your target.`
        }
        submitLabel="Add money"
        categories={categories}
        onSubmit={async (v) => {
          await addEnvelopeEntry({ envelopeId: envelope.id, kind: "deposit", ...v });
          if (hasGoal && !reached && balance + parseFloat(v.amount) >= goalAmount - 0.001) celebrate();
        }}
      />

      <MoneyEntryDialog
        open={mode === "withdrawal"}
        onOpenChange={(o) => !o && setMode(null)}
        title={`Take out of ${envelope.name}`}
        description="Withdraw money from this envelope."
        submitLabel="Take out"
        max={balance}
        onSubmit={async (v) => {
          await addEnvelopeEntry({
            envelopeId: envelope.id,
            kind: "withdrawal",
            amount: v.amount,
            date: v.date,
            note: v.note,
          });
        }}
      />

      <EnvelopeFormDialog envelope={envelope} open={showEdit} onOpenChange={setShowEdit} />

      <ConfirmDialog
        open={showDelete}
        onOpenChange={setShowDelete}
        title="Delete envelope"
        description={
          <>
            Delete &quot;{envelope.name}&quot; and its history? Expenses already logged
            in your budget will stay.
          </>
        }
        onConfirm={() => deleteEnvelope(envelope.id)}
      />

      <ConfirmDialog
        open={!!entryToDelete}
        onOpenChange={(o) => !o && setEntryToDelete(null)}
        title="Delete entry"
        description={
          <>
            Remove this {formatCurrency(entryToDelete?.amount ?? 0)}{" "}
            {entryToDelete?.kind === "withdrawal" ? "withdrawal" : "deposit"}?
            {entryToDelete?.transactionId &&
              " The matching budget expense will be removed too."}
          </>
        }
        onConfirm={async () => {
          if (entryToDelete) await deleteEnvelopeEntry(entryToDelete.id);
        }}
      />
    </div>
  );
}
