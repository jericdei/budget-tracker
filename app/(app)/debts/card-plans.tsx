"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import {
  CalendarRange,
  Check,
  CircleCheckBig,
  CirclePause,
  CirclePlay,
  Pencil,
  Plus,
  Receipt,
  Repeat,
  Trash2,
} from "lucide-react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { MoneyEntryDialog } from "@/components/money-entry-dialog";
import { GoalProgress } from "@/components/fun";
import { celebrate } from "@/components/celebrate";
import {
  deleteCardPlan,
  logCardPlanCharge,
  setCardPlanEnded,
  type CardPlanSummary,
} from "@/lib/db/cards";
import { formatCurrency, formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { PlanFormDialog } from "./plan-form-dialog";

type Category = { id: string; name: string };

function currentMonthName() {
  return new Date().toLocaleString("en-US", { month: "long", timeZone: "Asia/Manila" });
}

/** A card's installments and subscriptions, with progress and a "log charge" button. */
export function CardPlans({
  cardId,
  cardName,
  plans,
  categories,
}: {
  cardId: string;
  cardName: string;
  plans: CardPlanSummary[];
  categories: Category[];
}) {
  const [showAdd, setShowAdd] = useState(false);
  const active = plans.filter((p) => p.status === "active");
  const monthlyTotal = active.reduce((acc, p) => acc + p.monthlyAmount, 0);

  return (
    <div className="rounded-3xl border border-violet-100 bg-card/90 p-4 shadow-sm dark:border-white/10">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-medium">Installments & subscriptions</p>
          <p className="text-xs text-muted-foreground">
            {active.length === 0
              ? plans.length === 0
                ? "Fixed monthly charges on this card"
                : "Nothing running right now"
              : `${formatCurrency(monthlyTotal)} a month · ${active.length} running`}
          </p>
        </div>
        <Button size="sm" variant="outline" onClick={() => setShowAdd(true)}>
          <Plus className="size-4" />
          Add
        </Button>
      </div>

      {plans.length > 0 && (
        <ul className="mt-3 space-y-2">
          {plans.map((p) => (
            <PlanRow key={p.id} plan={p} cardName={cardName} categories={categories} />
          ))}
        </ul>
      )}

      {showAdd && (
        <PlanFormDialog
          cardId={cardId}
          cardName={cardName}
          categories={categories}
          open={showAdd}
          onOpenChange={setShowAdd}
        />
      )}
    </div>
  );
}

function PlanRow({
  plan,
  cardName,
  categories,
}: {
  plan: CardPlanSummary;
  cardName: string;
  categories: Category[];
}) {
  const [showLog, setShowLog] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [isPending, startTransition] = useTransition();

  const Icon = plan.kind === "installment" ? CalendarRange : Repeat;
  const done = plan.status === "completed";
  const ended = plan.status === "ended";
  const month = currentMonthName();

  let progressText: string;
  if (done) {
    progressText = `Completed! All ${plan.totalMonths} month${plan.totalMonths === 1 ? "" : "s"} charged`;
  } else if (plan.totalMonths !== null) {
    progressText = `${plan.monthsPaid} of ${plan.totalMonths} months · ${formatCurrency((plan.monthsLeft ?? 0) * plan.monthlyAmount)} left`;
  } else {
    progressText = `${plan.monthsPaid} month${plan.monthsPaid === 1 ? "" : "s"} charged`;
  }

  return (
    <li
      className={cn(
        "rounded-2xl bg-muted/60 p-3 text-sm",
        done && "bg-emerald-50 dark:bg-emerald-500/10",
        ended && "opacity-70"
      )}
    >
      <div className="flex items-start gap-3">
        <div
          className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-xl",
            done
              ? "bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400"
              : "bg-violet-100 text-violet-600 dark:bg-violet-500/20 dark:text-violet-300"
          )}
        >
          {done ? <CircleCheckBig className="size-5" /> : <Icon className="size-5" />}
        </div>
        <div className="min-w-0 flex-1">
          <p className="line-clamp-2 font-semibold break-words">{plan.name}</p>
          <p className="text-xs text-muted-foreground">
            {formatCurrency(plan.monthlyAmount)}/mo
            {plan.categoryName ? ` · ${plan.categoryName}` : ""}
            {ended ? " · Cancelled" : ""}
          </p>
        </div>
        <div className="flex shrink-0 items-center">
          <Button
            variant="ghost"
            size="icon-xs"
            className="text-muted-foreground"
            onClick={() => setShowEdit(true)}
            aria-label={`Edit ${plan.name}`}
          >
            <Pencil />
          </Button>
          <Button
            variant="ghost"
            size="icon-xs"
            className="text-muted-foreground hover:text-destructive"
            onClick={() => setShowDelete(true)}
            aria-label={`Delete ${plan.name}`}
          >
            <Trash2 />
          </Button>
        </div>
      </div>

      {plan.totalMonths !== null && (
        <GoalProgress value={plan.monthsPaid} goal={plan.totalMonths} className="mt-3 h-2" />
      )}
      <p
        className={cn(
          "mt-1.5 text-xs",
          done ? "font-semibold text-emerald-700 dark:text-emerald-400" : "text-muted-foreground"
        )}
      >
        {progressText}
        {plan.lastChargeDate && !done ? ` · last ${formatDate(plan.lastChargeDate)}` : ""}
      </p>

      {!done && (
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
          {ended ? (
            <span className="text-xs text-muted-foreground">Not charging anymore</span>
          ) : plan.chargedThisMonth ? (
            <span className="flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              <Check className="size-3.5" /> Charged for {month}
            </span>
          ) : (
            <span className="text-xs font-medium text-amber-700 dark:text-amber-400">
              {month}: not logged yet
            </span>
          )}
          <div className="ml-auto flex items-center gap-1">
            {plan.kind === "subscription" && (
              <Button
                size="sm"
                variant="ghost"
                disabled={isPending}
                onClick={() => startTransition(() => setCardPlanEnded(plan.id, !ended))}
              >
                {ended ? <CirclePlay /> : <CirclePause />}
                {ended ? "Resume" : "Cancel"}
              </Button>
            )}
            {!ended && (
              <Button size="sm" onClick={() => setShowLog(true)}>
                <Receipt />
                Log charge
              </Button>
            )}
          </div>
        </div>
      )}

      {showLog && (
        <MoneyEntryDialog
          open={showLog}
          onOpenChange={setShowLog}
          title={`Log ${plan.name}`}
          description={
            plan.totalMonths !== null
              ? `Month ${plan.monthsPaid + 1} of ${plan.totalMonths}, charged to ${cardName}. It counts as spending and adds to the card balance.`
              : `This month's charge on ${cardName}. It counts as spending and adds to the card balance.`
          }
          submitLabel="Log charge"
          defaultAmount={plan.monthlyAmount}
          categories={categories}
          categoryRequired
          defaultCategoryId={plan.budgetCategoryId}
          notePlaceholder="Optional"
          onSubmit={async (v) => {
            const { completed } = await logCardPlanCharge({
              planId: plan.id,
              amount: v.amount,
              date: v.date,
              note: v.note,
              budgetCategoryId: v.budgetCategoryId,
            });
            if (completed) celebrate();
          }}
        />
      )}

      {showEdit && (
        <PlanFormDialog
          cardId={plan.cardId}
          cardName={cardName}
          categories={categories}
          plan={plan}
          open={showEdit}
          onOpenChange={setShowEdit}
        />
      )}

      <ConfirmDialog
        open={showDelete}
        onOpenChange={setShowDelete}
        title="Delete installment"
        description={
          <>
            Stop tracking &quot;{plan.name}&quot;? Charges you already logged stay in your
            spending and on the card.
          </>
        }
        onConfirm={() => deleteCardPlan(plan.id)}
      />
    </li>
  );
}
