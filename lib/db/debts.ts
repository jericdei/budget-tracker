"use server";

import { revalidatePath } from "next/cache";
import { asc, desc, eq, sum } from "drizzle-orm";
import { db } from "./index";
import { debtPayments, debts, transactions } from "./schema";
import { roundToTwoDecimals } from "@/lib/format";

function refresh() {
  revalidatePath("/", "layout");
}

export type DebtWithPayments = Awaited<ReturnType<typeof getDebts>>[number];

/** All debts with their payments and current balance. Active debts first. */
export async function getDebts() {
  const [rows, payments] = await Promise.all([
    db.select().from(debts).orderBy(asc(debts.createdAt)),
    db.select().from(debtPayments).orderBy(desc(debtPayments.date)),
  ]);

  return rows
    .map((d) => {
      const own = payments
        .filter((p) => p.debtId === d.id)
        .map((p) => ({ ...p, amount: Number(p.amount) }));
      const original = Number(d.originalAmount);
      const paid = own.reduce((acc, p) => acc + p.amount, 0);
      return {
        id: d.id,
        name: d.name,
        lender: d.lender,
        notes: d.notes,
        dueDay: d.dueDay,
        originalAmount: original,
        paid,
        balance: Math.max(0, original - paid),
        payments: own,
      };
    })
    .sort((a, b) => {
      const aDone = a.balance <= 0 ? 1 : 0;
      const bDone = b.balance <= 0 ? 1 : 0;
      return aDone - bDone || b.balance - a.balance;
    });
}

export async function getTotalDebtBalance() {
  const [owed] = await db.select({ total: sum(debts.originalAmount) }).from(debts);
  const [paid] = await db.select({ total: sum(debtPayments.amount) }).from(debtPayments);
  return Math.max(0, Number(owed?.total ?? 0) - Number(paid?.total ?? 0));
}

export async function createDebt(data: {
  name: string;
  lender?: string;
  originalAmount: string;
  dueDay?: number | null;
  notes?: string;
}) {
  await db.insert(debts).values({
    name: data.name,
    lender: data.lender || null,
    originalAmount: roundToTwoDecimals(data.originalAmount),
    dueDay: data.dueDay ?? null,
    notes: data.notes || null,
  });
  refresh();
}

export async function updateDebt(
  id: string,
  data: {
    name: string;
    lender?: string;
    originalAmount: string;
    dueDay?: number | null;
    notes?: string;
  },
) {
  await db
    .update(debts)
    .set({
      name: data.name,
      lender: data.lender || null,
      originalAmount: roundToTwoDecimals(data.originalAmount),
      dueDay: data.dueDay ?? null,
      notes: data.notes || null,
    })
    .where(eq(debts.id, id));
  refresh();
}

/** Deletes the debt and its payments. Expenses already logged in the budget are kept. */
export async function deleteDebt(id: string) {
  await db.delete(debts).where(eq(debts.id, id));
  refresh();
}

export async function addDebtPayment(data: {
  debtId: string;
  amount: string;
  date: string;
  note?: string;
  /** Also log this payment as an expense in this budget category. */
  budgetCategoryId?: string;
}) {
  await db.transaction(async (tx) => {
    const [debt] = await tx
      .select({ name: debts.name })
      .from(debts)
      .where(eq(debts.id, data.debtId));
    if (!debt) throw new Error("Debt not found");

    let transactionId: string | null = null;
    if (data.budgetCategoryId) {
      const [txn] = await tx
        .insert(transactions)
        .values({
          amount: roundToTwoDecimals(data.amount),
          budgetCategoryId: data.budgetCategoryId,
          date: new Date(data.date),
          description: data.note || `${debt.name} payment`,
        })
        .returning({ id: transactions.id });
      transactionId = txn.id;
    }

    await tx.insert(debtPayments).values({
      debtId: data.debtId,
      amount: roundToTwoDecimals(data.amount),
      date: new Date(data.date),
      note: data.note || null,
      transactionId,
    });
  });
  refresh();
}

/** Deletes a payment and the budget expense that was logged with it. */
export async function deleteDebtPayment(id: string) {
  await db.transaction(async (tx) => {
    const [payment] = await tx
      .delete(debtPayments)
      .where(eq(debtPayments.id, id))
      .returning({ transactionId: debtPayments.transactionId });
    if (payment?.transactionId) {
      await tx.delete(transactions).where(eq(transactions.id, payment.transactionId));
    }
  });
  refresh();
}
