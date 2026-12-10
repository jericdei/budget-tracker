import {
  pgTable,
  text,
  uuid,
  decimal,
  timestamp,
  pgEnum,
  integer,
} from "drizzle-orm/pg-core";

export const budgetCategoryTypeEnum = pgEnum("budget_category_type", [
  "expense",
  "savings",
  "insurance",
  "other",
  "debt",
]);

export const budgetCategories = pgTable("budget_categories", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  type: budgetCategoryTypeEnum("type").notNull().default("expense"),
  allocatedAmount: decimal("allocated_amount", {
    precision: 12,
    scale: 2,
  }).notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const budgetPeriods = pgTable("budget_periods", {
  id: uuid("id").primaryKey().defaultRandom(),
  startedAt: timestamp("started_at").notNull().defaultNow(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const fundSourceEnum = pgEnum("fund_source", ["bank", "cash", "receivable"]);

export const incomeTransactions = pgTable("income_transactions", {
  id: uuid("id").primaryKey().defaultRandom(),
  amount: decimal("amount", { precision: 12, scale: 2 }).notNull(),
  /** Where the money is: in the bank, as cash, or still owed to you (receivable). */
  source: fundSourceEnum("source").notNull().default("bank"),
  date: timestamp("date").notNull(),
  description: text("description"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const creditCards = pgTable("credit_cards", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  /** Day of the month the bill is due (1–31). */
  dueDay: integer("due_day").notNull(),
  /** How much you allow yourself to charge per calendar month. */
  monthlyLimit: decimal("monthly_limit", { precision: 12, scale: 2 }).notNull(),
  /** Balance already owed when the card was added. */
  openingBalance: decimal("opening_balance", { precision: 12, scale: 2 })
    .notNull()
    .default("0"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

/** Payments toward a card's balance. Not budget spending: the purchases already were. */
export const cardPayments = pgTable("card_payments", {
  id: uuid("id").primaryKey().defaultRandom(),
  cardId: uuid("card_id")
    .notNull()
    .references(() => creditCards.id, { onDelete: "cascade" }),
  amount: decimal("amount", { precision: 12, scale: 2 }).notNull(),
  date: timestamp("date").notNull(),
  note: text("note"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const cardPlanKindEnum = pgEnum("card_plan_kind", ["installment", "subscription"]);

/**
 * A fixed monthly charge on a credit card: an installment (a set number of months)
 * or a subscription (open-ended, or a fixed term). Each month's charge is logged as a
 * card transaction linked by `transactions.card_plan_id`.
 */
export const cardPlans = pgTable("card_plans", {
  id: uuid("id").primaryKey().defaultRandom(),
  cardId: uuid("card_id")
    .notNull()
    .references(() => creditCards.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  kind: cardPlanKindEnum("kind").notNull(),
  monthlyAmount: decimal("monthly_amount", { precision: 12, scale: 2 }).notNull(),
  /** Number of monthly charges in total; null for an open-ended subscription. */
  totalMonths: integer("total_months"),
  /** Months already charged before you started tracking it here. */
  paidBefore: integer("paid_before").notNull().default(0),
  /** Budget category each month's charge is logged under. */
  budgetCategoryId: uuid("budget_category_id").references(() => budgetCategories.id, {
    onDelete: "set null",
  }),
  /** Set when a subscription is cancelled (or a plan is stopped early). */
  endedAt: timestamp("ended_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const transactions = pgTable("transactions", {
  id: uuid("id").primaryKey().defaultRandom(),
  amount: decimal("amount", { precision: 12, scale: 2 }).notNull(),
  budgetCategoryId: uuid("budget_category_id")
    .notNull()
    .references(() => budgetCategories.id, { onDelete: "cascade" }),
  date: timestamp("date").notNull(),
  description: text("description"),
  imageData: text("image_data"),
  imageType: text("image_type"),
  /** Paid with this credit card; null means paid from funds. */
  creditCardId: uuid("credit_card_id").references(() => creditCards.id, {
    onDelete: "set null",
  }),
  /** One month's charge of this installment or subscription. */
  cardPlanId: uuid("card_plan_id").references(() => cardPlans.id, {
    onDelete: "set null",
  }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

/**
 * A debt is backed by a budget category (type "debt"): its name and per-period budget
 * live on the category, and every transaction in that category counts as a payment.
 */
export const debts = pgTable("debts", {
  id: uuid("id").primaryKey().defaultRandom(),
  budgetCategoryId: uuid("budget_category_id")
    .notNull()
    .unique()
    .references(() => budgetCategories.id, { onDelete: "cascade" }),
  lender: text("lender"),
  originalAmount: decimal("original_amount", { precision: 12, scale: 2 }).notNull(),
  /** Day of the month a payment is usually due (1–31). */
  dueDay: integer("due_day"),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const envelopeEntryKindEnum = pgEnum("envelope_entry_kind", [
  "deposit",
  "withdrawal",
]);

export const savingsEnvelopes = pgTable("savings_envelopes", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  /** Optional target to save up to; null means no target. */
  goalAmount: decimal("goal_amount", { precision: 12, scale: 2 }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const envelopeEntries = pgTable("envelope_entries", {
  id: uuid("id").primaryKey().defaultRandom(),
  envelopeId: uuid("envelope_id")
    .notNull()
    .references(() => savingsEnvelopes.id, { onDelete: "cascade" }),
  kind: envelopeEntryKindEnum("kind").notNull(),
  amount: decimal("amount", { precision: 12, scale: 2 }).notNull(),
  date: timestamp("date").notNull(),
  note: text("note"),
  /** Budget expense logged together with this deposit, if any. */
  transactionId: uuid("transaction_id").references(() => transactions.id, {
    onDelete: "set null",
  }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type Debt = typeof debts.$inferSelect;
export type CreditCard = typeof creditCards.$inferSelect;
export type CardPlan = typeof cardPlans.$inferSelect;
export type SavingsEnvelope = typeof savingsEnvelopes.$inferSelect;

export type BudgetCategory = typeof budgetCategories.$inferSelect;
export type NewBudgetCategory = typeof budgetCategories.$inferInsert;
export type Transaction = typeof transactions.$inferSelect;
export type NewTransaction = typeof transactions.$inferInsert;
