"use server";

import { revalidatePath } from "next/cache";
import { and, asc, desc, eq, isNull, ne, sum } from "drizzle-orm";
import { db } from "./index";
import { budgetCategories, debts, transactions } from "./schema";
import { roundToTwoDecimals } from "@/lib/format";

function refresh() {
  revalidatePath("/", "layout");
}

export type DebtWithPayments = Awaited<ReturnType<typeof getDebts>>[number];

/**
 * All debts with their payments (= every transaction in the debt's budget category,
 * across all periods) and current balance. Active debts first.
 */
export async function getDebts() {
  const rows = await db
    .select({
      id: debts.id,
      categoryId: debts.budgetCategoryId,
      name: budgetCategories.name,
      perPeriod: budgetCategories.allocatedAmount,
      lender: debts.lender,
      notes: debts.notes,
      dueDay: debts.dueDay,
      originalAmount: debts.originalAmount,
    })
    .from(debts)
    .innerJoin(budgetCategories, eq(debts.budgetCategoryId, budgetCategories.id))
    .orderBy(asc(debts.createdAt));

  const payments = rows.length
    ? await db
        .select({
          id: transactions.id,
          categoryId: transactions.budgetCategoryId,
          amount: transactions.amount,
          date: transactions.date,
          note: transactions.description,
        })
        .from(transactions)
        .innerJoin(debts, eq(debts.budgetCategoryId, transactions.budgetCategoryId))
        .orderBy(desc(transactions.date))
    : [];

  return rows
    .map((d) => {
      const own = payments
        .filter((p) => p.categoryId === d.categoryId)
        .map((p) => ({ id: p.id, amount: Number(p.amount), date: p.date, note: p.note }));
      const original = Number(d.originalAmount);
      const paid = own.reduce((acc, p) => acc + p.amount, 0);
      return {
        ...d,
        perPeriod: Number(d.perPeriod),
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
  const list = await getDebts();
  return list.reduce((acc, d) => acc + d.balance, 0);
}

/** Budget categories that aren't backing a debt yet, for "use an existing category". */
export async function getLinkableCategories() {
  return db
    .select({ id: budgetCategories.id, name: budgetCategories.name })
    .from(budgetCategories)
    .leftJoin(debts, eq(debts.budgetCategoryId, budgetCategories.id))
    .where(and(isNull(debts.id), ne(budgetCategories.type, "debt")))
    .orderBy(asc(budgetCategories.name));
}

/** How much has already been spent in a category (all time), shown when linking it. */
export async function getCategoryTotal(categoryId: string) {
  const [row] = await db
    .select({ total: sum(transactions.amount) })
    .from(transactions)
    .where(eq(transactions.budgetCategoryId, categoryId));
  return Number(row?.total ?? 0);
}

type DebtInput = {
  name: string;
  lender?: string;
  originalAmount: string;
  /** Amount budgeted for this debt each period. */
  perPeriod: string;
  dueDay?: number | null;
  notes?: string;
};

/**
 * Creates a debt and its budget category. With `existingCategoryId`, that category is
 * turned into the debt's category instead, and its past transactions count as payments.
 */
export async function createDebt(data: DebtInput & { existingCategoryId?: string }) {
  await db.transaction(async (tx) => {
    let categoryId = data.existingCategoryId;
    if (categoryId) {
      await tx
        .update(budgetCategories)
        .set({
          name: data.name,
          type: "debt",
          allocatedAmount: roundToTwoDecimals(data.perPeriod),
        })
        .where(eq(budgetCategories.id, categoryId));
    } else {
      const [cat] = await tx
        .insert(budgetCategories)
        .values({
          name: data.name,
          type: "debt",
          allocatedAmount: roundToTwoDecimals(data.perPeriod),
        })
        .returning({ id: budgetCategories.id });
      categoryId = cat.id;
    }

    await tx.insert(debts).values({
      budgetCategoryId: categoryId,
      lender: data.lender || null,
      originalAmount: roundToTwoDecimals(data.originalAmount),
      dueDay: data.dueDay ?? null,
      notes: data.notes || null,
    });
  });
  refresh();
}

export async function updateDebt(id: string, data: DebtInput) {
  await db.transaction(async (tx) => {
    const [debt] = await tx
      .update(debts)
      .set({
        lender: data.lender || null,
        originalAmount: roundToTwoDecimals(data.originalAmount),
        dueDay: data.dueDay ?? null,
        notes: data.notes || null,
      })
      .where(eq(debts.id, id))
      .returning({ categoryId: debts.budgetCategoryId });
    if (!debt) throw new Error("Debt not found");

    await tx
      .update(budgetCategories)
      .set({ name: data.name, allocatedAmount: roundToTwoDecimals(data.perPeriod) })
      .where(eq(budgetCategories.id, debt.categoryId));
  });
  refresh();
}

/**
 * Stops tracking a debt. Its category becomes a regular expense category, so the
 * payments stay in your spending history (delete the category from Budget to remove them).
 */
export async function deleteDebt(id: string) {
  await db.transaction(async (tx) => {
    const [debt] = await tx
      .delete(debts)
      .where(eq(debts.id, id))
      .returning({ categoryId: debts.budgetCategoryId });
    if (debt) {
      await tx
        .update(budgetCategories)
        .set({ type: "expense" })
        .where(eq(budgetCategories.id, debt.categoryId));
    }
  });
  refresh();
}
