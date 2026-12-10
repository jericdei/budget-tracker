"use server";

import { revalidatePath } from "next/cache";
import { asc, desc, eq, isNotNull } from "drizzle-orm";
import { db } from "./index";
import { budgetCategories, cardPayments, creditCards, transactions } from "./schema";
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

  const [purchases, payments] = await Promise.all([
    db
      .select({
        id: transactions.id,
        cardId: transactions.creditCardId,
        amount: transactions.amount,
        date: transactions.date,
        description: transactions.description,
        categoryName: budgetCategories.name,
      })
      .from(transactions)
      .innerJoin(budgetCategories, eq(transactions.budgetCategoryId, budgetCategories.id))
      .where(isNotNull(transactions.creditCardId))
      .orderBy(desc(transactions.date)),
    db.select().from(cardPayments).orderBy(desc(cardPayments.date)),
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
    };
  });
}

export async function getTotalCardBalance() {
  const cards = await getCreditCards();
  return cards.reduce((acc, c) => acc + c.balance, 0);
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
