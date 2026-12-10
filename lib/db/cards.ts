"use server";

import { revalidatePath } from "next/cache";
import { asc, count, desc, eq, isNotNull } from "drizzle-orm";
import { db } from "./index";
import {
  budgetCategories,
  cardPayments,
  cardPlans,
  creditCards,
  transactions,
} from "./schema";
import { roundToTwoDecimals } from "@/lib/format";

function refresh() {
  revalidatePath("/", "layout");
}

/** Calendar month containing `date`, in server time (same convention as budget periods). */
function monthBounds(date = new Date()) {
  const start = new Date(date.getFullYear(), date.getMonth(), 1);
  const end = new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59, 999);
  return { start, end };
}

export type CreditCardSummary = Awaited<ReturnType<typeof getCreditCards>>[number];

/**
 * Cards with their outstanding balance (opening balance + every purchase − every payment)
 * and this month's spending against the monthly limit.
 */
export async function getCreditCards() {
  const cards = await db.select().from(creditCards).orderBy(asc(creditCards.createdAt));
  if (cards.length === 0) return [];

  const [purchases, payments, plans] = await Promise.all([
    db
      .select({
        id: transactions.id,
        cardId: transactions.creditCardId,
        amount: transactions.amount,
        date: transactions.date,
        description: transactions.description,
        cardPlanId: transactions.cardPlanId,
        categoryName: budgetCategories.name,
      })
      .from(transactions)
      .innerJoin(budgetCategories, eq(transactions.budgetCategoryId, budgetCategories.id))
      .where(isNotNull(transactions.creditCardId))
      .orderBy(desc(transactions.date)),
    db.select().from(cardPayments).orderBy(desc(cardPayments.date)),
    db
      .select({ plan: cardPlans, categoryName: budgetCategories.name })
      .from(cardPlans)
      .leftJoin(budgetCategories, eq(cardPlans.budgetCategoryId, budgetCategories.id))
      .orderBy(asc(cardPlans.createdAt)),
  ]);

  const { start, end } = monthBounds();

  return cards.map((card) => {
    const own = purchases
      .filter((p) => p.cardId === card.id)
      .map((p) => ({ ...p, amount: Number(p.amount) }));
    const paid = payments
      .filter((p) => p.cardId === card.id)
      .map((p) => ({ id: p.id, amount: Number(p.amount), date: p.date, note: p.note }));

    const charged = own.reduce((acc, p) => acc + p.amount, 0);
    const paidTotal = paid.reduce((acc, p) => acc + p.amount, 0);
    const monthSpent = own
      .filter((p) => p.date >= start && p.date <= end)
      .reduce((acc, p) => acc + p.amount, 0);

    return {
      id: card.id,
      name: card.name,
      dueDay: card.dueDay,
      monthlyLimit: Number(card.monthlyLimit),
      openingBalance: Number(card.openingBalance),
      balance: Math.max(0, Number(card.openingBalance) + charged - paidTotal),
      monthSpent,
      purchases: own,
      payments: paid,
      plans: sortPlans(
        plans
          .filter((p) => p.plan.cardId === card.id)
          .map((p) =>
            summarizePlan(
              p.plan,
              p.categoryName,
              own.filter((t) => t.cardPlanId === p.plan.id),
              start,
              end
            )
          )
      ),
    };
  });
}

export type CardPlanSummary = ReturnType<typeof summarizePlan>;
export type CardPlanStatus = "active" | "completed" | "ended";

/**
 * Progress of an installment/subscription. Months paid = months charged before tracking
 * + charges logged here. A plan with a term is completed once every month is charged.
 */
function summarizePlan(
  plan: typeof cardPlans.$inferSelect,
  categoryName: string | null,
  charges: { id: string; amount: number; date: Date }[],
  monthStart: Date,
  monthEnd: Date
) {
  const monthlyAmount = Number(plan.monthlyAmount);
  const monthsPaid = plan.paidBefore + charges.length;
  const totalMonths = plan.totalMonths;
  const monthsLeft = totalMonths === null ? null : Math.max(0, totalMonths - monthsPaid);
  const status: CardPlanStatus =
    totalMonths !== null && monthsPaid >= totalMonths
      ? "completed"
      : plan.endedAt
        ? "ended"
        : "active";
  const lastCharge = charges[0] ?? null; // charges come newest first

  return {
    id: plan.id,
    cardId: plan.cardId,
    name: plan.name,
    kind: plan.kind,
    monthlyAmount,
    totalMonths,
    paidBefore: plan.paidBefore,
    budgetCategoryId: plan.budgetCategoryId,
    categoryName,
    endedAt: plan.endedAt,
    monthsPaid,
    monthsLeft,
    status,
    /** Still to be charged: only for active plans with a fixed number of months. */
    remaining: status === "active" && monthsLeft !== null ? monthsLeft * monthlyAmount : 0,
    chargedThisMonth: charges.some((c) => c.date >= monthStart && c.date <= monthEnd),
    lastChargeDate: lastCharge?.date ?? null,
    chargeCount: charges.length,
  };
}

function sortPlans(list: CardPlanSummary[]) {
  const rank: Record<CardPlanStatus, number> = { active: 0, ended: 1, completed: 2 };
  return list.sort((a, b) => rank[a.status] - rank[b.status]);
}

/**
 * Card balances owed now, plus installment months not yet charged (future payables).
 */
export async function getCardTotals() {
  const cards = await getCreditCards();
  return {
    balance: cards.reduce((acc, c) => acc + c.balance, 0),
    planRemaining: cards.reduce(
      (acc, c) => acc + c.plans.reduce((a, p) => a + p.remaining, 0),
      0
    ),
  };
}

/** Minimal list for "Paid with" pickers. */
export async function getCardOptions() {
  return db
    .select({ id: creditCards.id, name: creditCards.name })
    .from(creditCards)
    .orderBy(asc(creditCards.createdAt));
}

type CardInput = {
  name: string;
  dueDay: number;
  monthlyLimit: string;
  openingBalance?: string;
};

export async function createCreditCard(data: CardInput) {
  await db.insert(creditCards).values({
    name: data.name,
    dueDay: data.dueDay,
    monthlyLimit: roundToTwoDecimals(data.monthlyLimit),
    openingBalance: roundToTwoDecimals(data.openingBalance || "0"),
  });
  refresh();
}

export async function updateCreditCard(id: string, data: CardInput) {
  await db
    .update(creditCards)
    .set({
      name: data.name,
      dueDay: data.dueDay,
      monthlyLimit: roundToTwoDecimals(data.monthlyLimit),
      openingBalance: roundToTwoDecimals(data.openingBalance || "0"),
    })
    .where(eq(creditCards.id, id));
  refresh();
}

/** Removes the card and its payments. Purchases stay in your spending, just without the card. */
export async function deleteCreditCard(id: string) {
  await db.delete(creditCards).where(eq(creditCards.id, id));
  refresh();
}

export async function addCardPayment(data: {
  cardId: string;
  amount: string;
  date: string;
  note?: string;
}) {
  await db.insert(cardPayments).values({
    cardId: data.cardId,
    amount: roundToTwoDecimals(data.amount),
    date: new Date(data.date),
    note: data.note || null,
  });
  refresh();
}

export async function deleteCardPayment(id: string) {
  await db.delete(cardPayments).where(eq(cardPayments.id, id));
  refresh();
}

type PlanInput = {
  cardId: string;
  name: string;
  kind: "installment" | "subscription";
  monthlyAmount: string;
  /** Required for installments; null for an open-ended subscription. */
  totalMonths: number | null;
  paidBefore: number;
  budgetCategoryId: string | null;
};

function planValues(data: PlanInput) {
  const totalMonths = data.kind === "installment" ? (data.totalMonths ?? 1) : data.totalMonths;
  return {
    cardId: data.cardId,
    name: data.name,
    kind: data.kind,
    monthlyAmount: roundToTwoDecimals(data.monthlyAmount),
    totalMonths,
    paidBefore: Math.max(0, data.paidBefore),
    budgetCategoryId: data.budgetCategoryId,
  };
}

export async function createCardPlan(data: PlanInput) {
  await db.insert(cardPlans).values(planValues(data));
  refresh();
}

export async function updateCardPlan(id: string, data: PlanInput) {
  await db.update(cardPlans).set(planValues(data)).where(eq(cardPlans.id, id));
  refresh();
}

/** Deletes the plan. Charges already logged stay as card spending. */
export async function deleteCardPlan(id: string) {
  await db.delete(cardPlans).where(eq(cardPlans.id, id));
  refresh();
}

/** Cancel a subscription (or stop a plan early), or resume it with `ended: false`. */
export async function setCardPlanEnded(id: string, ended: boolean) {
  await db
    .update(cardPlans)
    .set({ endedAt: ended ? new Date() : null })
    .where(eq(cardPlans.id, id));
  refresh();
}

/**
 * Logs one month's charge: a transaction on the plan's card, under its budget category
 * (or the one picked now, which is then remembered on the plan).
 * Returns whether this charge completed the plan.
 */
export async function logCardPlanCharge(data: {
  planId: string;
  amount: string;
  date: string;
  note?: string;
  budgetCategoryId?: string;
}) {
  const [plan] = await db.select().from(cardPlans).where(eq(cardPlans.id, data.planId));
  if (!plan) throw new Error("Plan not found");
  const categoryId = data.budgetCategoryId ?? plan.budgetCategoryId;
  if (!categoryId) throw new Error("Pick a budget category");

  const [{ value: logged }] = await db
    .select({ value: count() })
    .from(transactions)
    .where(eq(transactions.cardPlanId, plan.id));
  const monthNumber = plan.paidBefore + logged + 1;
  const label =
    plan.totalMonths !== null
      ? `${plan.name} (${monthNumber} of ${plan.totalMonths})`
      : plan.name;

  await db.insert(transactions).values({
    amount: roundToTwoDecimals(data.amount),
    budgetCategoryId: categoryId,
    date: new Date(data.date),
    description: data.note ? `${label} · ${data.note}` : label,
    creditCardId: plan.cardId,
    cardPlanId: plan.id,
  });
  if (categoryId !== plan.budgetCategoryId) {
    await db.update(cardPlans).set({ budgetCategoryId: categoryId }).where(eq(cardPlans.id, plan.id));
  }
  refresh();
  return { completed: plan.totalMonths !== null && monthNumber >= plan.totalMonths };
}
