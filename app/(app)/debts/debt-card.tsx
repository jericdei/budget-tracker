"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  CalendarClock,
  ChevronDown,
  HandCoins,
  Pencil,
  Wallet,
  PartyPopper,
  Trash2,
} from "lucide-react";
import { CategoryIcon, GoalProgress } from "@/components/fun";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { MoneyEntryDialog } from "@/components/money-entry-dialog";
import { celebrate } from "@/components/celebrate";
import { DebtFormDialog } from "./debt-form-dialog";
import { deleteDebt, type DebtWithPayments } from "@/lib/db/debts";
import { createTransaction, deleteTransaction } from "@/lib/db/actions";
import { formatCurrency, formatDate, ordinal } from "@/lib/format";
import { cn } from "@/lib/utils";

export function DebtCard({ debt }: { debt: DebtWithPayments }) {
  const [showPay, setShowPay] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [paymentToDelete, setPaymentToDelete] = useState<
    DebtWithPayments["payments"][number] | null
  >(null);

  const paidOff = debt.balance <= 0;
  const pct = debt.originalAmount > 0 ? Math.round((debt.paid / debt.originalAmount) * 100) : 0;

  return (
    <div
      className={cn(
        "group animate-in rounded-3xl border bg-card p-4 shadow-sm fade-in slide-in-from-bottom-2 duration-500 transition-all hover:shadow-lg hover:shadow-violet-500/10 sm:p-5",
        paidOff
          ? "border-emerald-200 bg-emerald-50/60 dark:border-emerald-500/20 dark:bg-emerald-500/5"
          : "border-violet-100 dark:border-white/10"
      )}
    >
      <div className="flex items-start gap-3">
        <CategoryIcon name={debt.name} type="debt" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="min-w-0 font-display text-lg leading-tight font-semibold break-words">{debt.name}</p>
            {paidOff && (
              <span className="flex animate-pop items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                <PartyPopper className="size-3" /> Paid off!
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
            {debt.lender && <span>Owed to {debt.lender}</span>}
            {debt.dueDay && !paidOff && (
              <span className="flex items-center gap-1">
                <CalendarClock className="size-3" /> Due every {ordinal(debt.dueDay)}
              </span>
            )}
            {!paidOff && debt.perPeriod > 0 && (
              <span className="flex items-center gap-1">
                <Wallet className="size-3" /> {formatCurrency(debt.perPeriod)}/period in budget
              </span>
            )}
            {debt.notes && <span>{debt.notes}</span>}
          </div>
        </div>
        <div className="flex shrink-0 gap-0.5">
          <Button
            variant="ghost"
            size="icon-sm"
            className="text-muted-foreground hover:text-foreground"
            onClick={() => setShowEdit(true)}
            aria-label="Edit debt"
          >
            <Pencil className="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
            onClick={() => setShowDelete(true)}
            aria-label="Delete debt"
          >
            <Trash2 className="size-4" />
          </Button>
        </div>
      </div>

      <div className="mt-4 space-y-2">
        <div className="flex items-end justify-between gap-2">
          <div>
            <p className="text-xs font-medium text-muted-foreground">
              {paidOff ? "All done" : "Still owe"}
            </p>
            <p
              className={cn(
                "font-display text-2xl font-semibold",
                paidOff ? "text-emerald-600 dark:text-emerald-400" : "text-foreground"
              )}
            >
              {formatCurrency(debt.balance)}
            </p>
          </div>
          <p className="text-right text-xs text-muted-foreground">
            {formatCurrency(debt.paid)} of {formatCurrency(debt.originalAmount)}
            <br />
            <span className="font-semibold text-foreground">{pct}% paid</span>
          </p>
        </div>
        <GoalProgress value={debt.paid} goal={debt.originalAmount} />
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setShowHistory((v) => !v)}
          className="flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground disabled:opacity-50"
          disabled={debt.payments.length === 0}
          aria-expanded={showHistory}
        >
          <ChevronDown
            className={cn("size-4 transition-transform", showHistory && "rotate-180")}
          />
          {debt.payments.length === 0
            ? "No payments yet"
            : `${debt.payments.length} payment${debt.payments.length === 1 ? "" : "s"}`}
        </button>
        {!paidOff && (
          <Button size="sm" onClick={() => setShowPay(true)}>
            <HandCoins className="size-4" />
            Log payment
          </Button>
        )}
      </div>

      {showHistory && debt.payments.length > 0 && (
        <ul className="mt-3 animate-in space-y-1.5 fade-in slide-in-from-top-1">
          {debt.payments.map((p) => (
            <li
              key={p.id}
              className="flex items-center gap-3 rounded-2xl bg-muted/60 px-3 py-2 text-sm"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{p.note || "Payment"}</p>
                <p className="text-xs text-muted-foreground">{formatDate(p.date)}</p>
              </div>
              <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                {formatCurrency(p.amount)}
              </span>
              <Button
                variant="ghost"
                size="icon-xs"
                className="text-muted-foreground hover:text-destructive"
                onClick={() => setPaymentToDelete(p)}
                aria-label="Delete payment"
              >
                <Trash2 />
              </Button>
            </li>
          ))}
        </ul>
      )}

      {showPay && (
        <MoneyEntryDialog
          open={showPay}
          onOpenChange={setShowPay}
          title={`Pay ${debt.name}`}
          description="This adds a transaction in the debt's budget category, so it comes out of your funds."
          submitLabel="Log payment"
          max={debt.balance}
          defaultAmount={debt.perPeriod > 0 ? Math.min(debt.perPeriod, debt.balance) : undefined}
          onSubmit={async (v) => {
            await createTransaction({
              amount: v.amount,
              budgetCategoryId: debt.categoryId,
              date: v.date,
              description: v.note || `${debt.name} payment`,
            });
            if (parseFloat(v.amount) >= debt.balance - 0.001) celebrate();
          }}
        />
      )}

      <DebtFormDialog debt={debt} open={showEdit} onOpenChange={setShowEdit} />

      <ConfirmDialog
        open={showDelete}
        onOpenChange={setShowDelete}
        title="Stop tracking debt"
        description={
          <>
            Stop tracking &quot;{debt.name}&quot; as a debt? Its budget category and
            payments stay, as a regular expense category.
          </>
        }
        onConfirm={() => deleteDebt(debt.id)}
        confirmLabel="Stop tracking"
        loadingLabel="Removing..."
      />

      <ConfirmDialog
        open={!!paymentToDelete}
        onOpenChange={(o) => !o && setPaymentToDelete(null)}
        title="Delete payment"
        description={
          <>
            Remove this {formatCurrency(paymentToDelete?.amount ?? 0)} payment? Its
            transaction is deleted too, and the amount goes back to your funds.
          </>
        }
        onConfirm={async () => {
          if (paymentToDelete) await deleteTransaction(paymentToDelete.id);
        }}
      />
    </div>
  );
}
