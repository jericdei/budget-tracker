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

export const incomeTransactions = pgTable("income_transactions", {
  id: uuid("id").primaryKey().defaultRandom(),
  amount: decimal("amount", { precision: 12, scale: 2 }).notNull(),
  date: timestamp("date").notNull(),
  description: text("description"),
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
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const debts = pgTable("debts", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  lender: text("lender"),
  originalAmount: decimal("original_amount", { precision: 12, scale: 2 }).notNull(),
  /** Day of the month a payment is usually due (1–31). */
  dueDay: integer("due_day"),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const debtPayments = pgTable("debt_payments", {
  id: uuid("id").primaryKey().defaultRandom(),
  debtId: uuid("debt_id")
    .notNull()
    .references(() => debts.id, { onDelete: "cascade" }),
  amount: decimal("amount", { precision: 12, scale: 2 }).notNull(),
  date: timestamp("date").notNull(),
  note: text("note"),
  /** Budget expense logged together with this payment, if any. */
  transactionId: uuid("transaction_id").references(() => transactions.id, {
    onDelete: "set null",
  }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const envelopeEntryKindEnum = pgEnum("envelope_entry_kind", [
  "deposit",
  "withdrawal",
]);

export const savingsEnvelopes = pgTable("savings_envelopes", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  goalAmount: decimal("goal_amount", { precision: 12, scale: 2 }).notNull(),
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
export type SavingsEnvelope = typeof savingsEnvelopes.$inferSelect;

export type BudgetCategory = typeof budgetCategories.$inferSelect;
export type NewBudgetCategory = typeof budgetCategories.$inferInsert;
export type Transaction = typeof transactions.$inferSelect;
export type NewTransaction = typeof transactions.$inferInsert;
