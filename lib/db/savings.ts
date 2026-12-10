"use server";

import { revalidatePath } from "next/cache";
import { asc, desc, eq, sql } from "drizzle-orm";
import { db } from "./index";
import { envelopeEntries, savingsEnvelopes, transactions } from "./schema";
import { roundToTwoDecimals } from "@/lib/format";

function refresh() {
  revalidatePath("/", "layout");
}

export type EnvelopeWithEntries = Awaited<ReturnType<typeof getEnvelopes>>[number];

export async function getEnvelopes() {
  const [rows, entries] = await Promise.all([
    db.select().from(savingsEnvelopes).orderBy(asc(savingsEnvelopes.createdAt)),
    db.select().from(envelopeEntries).orderBy(desc(envelopeEntries.date)),
  ]);

  return rows.map((env) => {
    const own = entries
      .filter((e) => e.envelopeId === env.id)
      .map((e) => ({ ...e, amount: Number(e.amount) }));
    const balance = own.reduce(
      (acc, e) => acc + (e.kind === "deposit" ? e.amount : -e.amount),
      0,
    );
    return {
      id: env.id,
      name: env.name,
      goalAmount: env.goalAmount === null ? null : Number(env.goalAmount),
      balance,
      entries: own,
    };
  });
}

export async function getTotalSaved() {
  const [row] = await db
    .select({
      total: sql<string>`coalesce(sum(case when ${envelopeEntries.kind} = 'deposit' then ${envelopeEntries.amount} else -${envelopeEntries.amount} end), 0)`,
    })
    .from(envelopeEntries);
  return Number(row?.total ?? 0);
}

/** `goalAmount` empty or null means no target. */
function goalValue(goal: string | null | undefined) {
  return goal ? roundToTwoDecimals(goal) : null;
}

export async function createEnvelope(data: { name: string; goalAmount?: string | null }) {
  await db.insert(savingsEnvelopes).values({
    name: data.name,
    goalAmount: goalValue(data.goalAmount),
  });
  refresh();
}

export async function updateEnvelope(
  id: string,
  data: { name: string; goalAmount?: string | null },
) {
  await db
    .update(savingsEnvelopes)
    .set({
      name: data.name,
      goalAmount: goalValue(data.goalAmount),
    })
    .where(eq(savingsEnvelopes.id, id));
  refresh();
}

/** Deletes the envelope and its history. Expenses already logged in the budget are kept. */
export async function deleteEnvelope(id: string) {
  await db.delete(savingsEnvelopes).where(eq(savingsEnvelopes.id, id));
  refresh();
}

export async function addEnvelopeEntry(data: {
  envelopeId: string;
  kind: "deposit" | "withdrawal";
  amount: string;
  date: string;
  note?: string;
  /** Deposits only: also log as an expense in this budget category. */
  budgetCategoryId?: string;
}) {
  await db.transaction(async (tx) => {
    const [env] = await tx
      .select({ name: savingsEnvelopes.name })
      .from(savingsEnvelopes)
      .where(eq(savingsEnvelopes.id, data.envelopeId));
    if (!env) throw new Error("Envelope not found");

    let transactionId: string | null = null;
    if (data.kind === "deposit" && data.budgetCategoryId) {
      const [txn] = await tx
        .insert(transactions)
        .values({
          amount: roundToTwoDecimals(data.amount),
          budgetCategoryId: data.budgetCategoryId,
          date: new Date(data.date),
          description: data.note || `Saved to ${env.name}`,
        })
        .returning({ id: transactions.id });
      transactionId = txn.id;
    }

    await tx.insert(envelopeEntries).values({
      envelopeId: data.envelopeId,
      kind: data.kind,
      amount: roundToTwoDecimals(data.amount),
      date: new Date(data.date),
      note: data.note || null,
      transactionId,
    });
  });
  refresh();
}

/** Deletes an entry and the budget expense that was logged with it. */
export async function deleteEnvelopeEntry(id: string) {
  await db.transaction(async (tx) => {
    const [entry] = await tx
      .delete(envelopeEntries)
      .where(eq(envelopeEntries.id, id))
      .returning({ transactionId: envelopeEntries.transactionId });
    if (entry?.transactionId) {
      await tx.delete(transactions).where(eq(transactions.id, entry.transactionId));
    }
  });
  refresh();
}
