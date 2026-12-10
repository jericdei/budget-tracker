"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { CalendarClock, ChevronDown, Nfc, Pencil, Trash2, Wallet } from "lucide-react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { MoneyEntryDialog } from "@/components/money-entry-dialog";
import { celebrate } from "@/components/celebrate";
import { FunProgress } from "@/components/fun";
import { CardFormDialog } from "./card-form-dialog";
import { CardPlans } from "./card-plans";
import {
  addCardPayment,
  deleteCardPayment,
  deleteCreditCard,
  type CreditCardSummary,
} from "@/lib/db/cards";
import { formatCurrency, formatDate, ordinal } from "@/lib/format";
import { cn } from "@/lib/utils";

const GRADIENTS = [
  "from-violet-600 via-purple-600 to-fuchsia-500",
  "from-indigo-600 via-violet-600 to-purple-500",
  "from-fuchsia-600 via-pink-500 to-rose-400",
  "from-slate-800 via-violet-900 to-purple-700",
];

type HistoryItem =
  | { kind: "purchase"; id: string; amount: number; date: Date; label: string }
  | { kind: "payment"; id: string; amount: number; date: Date; label: string };

export function CreditCardTile({
  card,
  index,
  categories,
}: {
  card: CreditCardSummary;
  index: number;
  categories: { id: string; name: string }[];
}) {
  const [showPay, setShowPay] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [paymentToDelete, setPaymentToDelete] = useState<HistoryItem | null>(null);

  const over = card.monthSpent > card.monthlyLimit;
  const left = card.monthlyLimit - card.monthSpent;

  const history: HistoryItem[] = [
    ...card.purchases.map((p) => ({
      kind: "purchase" as const,
      id: p.id,
      amount: p.amount,
      date: new Date(p.date),
      label: p.description || p.categoryName,
    })),
    ...card.payments.map((p) => ({
      kind: "payment" as const,
      id: p.id,
      amount: p.amount,
      date: new Date(p.date),
      label: p.note || "Card payment",
    })),
  ].sort((a, b) => b.date.getTime() - a.date.getTime());

  return (
    <div className="animate-in space-y-3 fade-in slide-in-from-bottom-2 duration-500">
      {/* The card itself */}
      <div
        className={cn(
          "group relative overflow-hidden rounded-3xl bg-gradient-to-br p-5 text-white shadow-xl shadow-violet-500/25 transition-transform duration-300 hover:-translate-y-1 hover:-rotate-1",
          GRADIENTS[index % GRADIENTS.length]
        )}
      >
        <div aria-hidden className="absolute -top-12 -right-10 size-40 rounded-full bg-white/10" />
        <div aria-hidden className="absolute -bottom-16 -left-10 size-40 rounded-full bg-white/5" />
        <div className="relative flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="line-clamp-2 font-display text-lg leading-tight font-semibold break-words">{card.name}</p>
            <p className="flex items-center gap-1 text-xs text-white/80">
              <CalendarClock className="size-3" /> Due every {ordinal(card.dueDay)}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-0.5">
            <Button
              variant="ghost"
              size="icon-sm"
              className="text-white/80 hover:bg-white/15 hover:text-white"
              onClick={() => setShowEdit(true)}
              aria-label="Edit card"
            >
              <Pencil className="size-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              className="text-white/80 hover:bg-white/15 hover:text-white"
              onClick={() => setShowDelete(true)}
              aria-label="Delete card"
            >
              <Trash2 className="size-4" />
            </Button>
          </div>
        </div>
        <div className="relative mt-5 flex items-end justify-between gap-3">
          <div>
            <p className="text-xs text-white/75">Balance to pay</p>
            <p className="font-display text-3xl font-semibold">{formatCurrency(card.balance)}</p>
          </div>
          <Nfc className="size-7 text-white/50" aria-hidden />
        </div>
      </div>

      {/* This month vs limit */}
      <div className="rounded-3xl border border-violet-100 bg-card/90 p-4 shadow-sm dark:border-white/10">
        <div className="flex items-baseline justify-between gap-2 text-sm">
          <span className="font-medium">This month</span>
          <span className={cn("text-xs", over ? "font-semibold text-rose-600 dark:text-rose-400" : "text-muted-foreground")}>
            {formatCurrency(card.monthSpent)} / {formatCurrency(card.monthlyLimit)}
          </span>
        </div>
        <FunProgress spent={card.monthSpent} total={card.monthlyLimit} className="mt-2" />
        <p className={cn("mt-1.5 text-xs", over ? "text-rose-600 dark:text-rose-400" : "text-muted-foreground")}>
          {over
            ? `${formatCurrency(-left)} over your monthly limit`
            : `${formatCurrency(left)} left to charge this month`}
        </p>

        <div className="mt-3 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setShowHistory((v) => !v)}
            className="flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground disabled:opacity-50"
            disabled={history.length === 0}
            aria-expanded={showHistory}
          >
            <ChevronDown className={cn("size-4 transition-transform", showHistory && "rotate-180")} />
            {history.length === 0 ? "No activity yet" : `Activity (${history.length})`}
          </button>
          <Button size="sm" onClick={() => setShowPay(true)} disabled={card.balance <= 0}>
            <Wallet className="size-4" />
            Pay card
          </Button>
        </div>

        {showHistory && history.length > 0 && (
          <ul className="mt-3 max-h-72 animate-in space-y-1.5 overflow-y-auto fade-in slide-in-from-top-1">
            {history.map((h) => (
              <li
                key={`${h.kind}-${h.id}`}
                className="flex items-center gap-3 rounded-2xl bg-muted/60 px-3 py-2 text-sm"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{h.label}</p>
                  <p className="text-xs text-muted-foreground">
                    {h.kind === "payment" ? "Payment · " : ""}
                    {formatDate(h.date)}
                  </p>
                </div>
                <span
                  className={cn(
                    "font-semibold",
                    h.kind === "payment"
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-rose-600 dark:text-rose-400"
                  )}
                >
                  {h.kind === "payment" ? "-" : "+"}
                  {formatCurrency(h.amount)}
                </span>
                {h.kind === "payment" && (
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    className="text-muted-foreground hover:text-destructive"
                    onClick={() => setPaymentToDelete(h)}
                    aria-label="Delete payment"
                  >
                    <Trash2 />
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      <CardPlans
        cardId={card.id}
        cardName={card.name}
        plans={card.plans}
        categories={categories}
      />

      {showPay && (
        <MoneyEntryDialog
          open={showPay}
          onOpenChange={setShowPay}
          title={`Pay ${card.name}`}
          description="Lowers the card balance. It isn't counted as new spending: the purchases already were."
          submitLabel="Log payment"
          max={card.balance}
          defaultAmount={card.balance}
          onSubmit={async (v) => {
            await addCardPayment({ cardId: card.id, amount: v.amount, date: v.date, note: v.note });
            if (parseFloat(v.amount) >= card.balance - 0.001) celebrate();
          }}
        />
      )}

      <CardFormDialog card={card} open={showEdit} onOpenChange={setShowEdit} />

      <ConfirmDialog
        open={showDelete}
        onOpenChange={setShowDelete}
        title="Delete card"
        description={
          <>
            Delete &quot;{card.name}&quot; and its payment history? Purchases made with it
            stay in your spending, just without the card.
          </>
        }
        onConfirm={() => deleteCreditCard(card.id)}
      />

      <ConfirmDialog
        open={!!paymentToDelete}
        onOpenChange={(o) => !o && setPaymentToDelete(null)}
        title="Delete payment"
        description={<>Remove this {formatCurrency(paymentToDelete?.amount ?? 0)} card payment?</>}
        onConfirm={async () => {
          if (paymentToDelete) await deleteCardPayment(paymentToDelete.id);
        }}
      />
    </div>
  );
}
