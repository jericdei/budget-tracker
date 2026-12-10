-- 1. Add the "debt" category type.
-- Recreate the enum instead of ALTER TYPE ... ADD VALUE: an added value can't be used in
-- the same transaction, and the data conversion below needs it.
ALTER TYPE "public"."budget_category_type" RENAME TO "budget_category_type_old";--> statement-breakpoint
CREATE TYPE "public"."budget_category_type" AS ENUM('expense', 'savings', 'insurance', 'other', 'debt');--> statement-breakpoint
ALTER TABLE "budget_categories" ALTER COLUMN "type" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "budget_categories" ALTER COLUMN "type" TYPE "public"."budget_category_type" USING "type"::text::"public"."budget_category_type";--> statement-breakpoint
ALTER TABLE "budget_categories" ALTER COLUMN "type" SET DEFAULT 'expense';--> statement-breakpoint
DROP TYPE "public"."budget_category_type_old";--> statement-breakpoint

-- 2. Debts are now backed by a budget category; payments are transactions in it.
ALTER TABLE "debts" ADD COLUMN "budget_category_id" uuid;--> statement-breakpoint
UPDATE "debts" SET "budget_category_id" = gen_random_uuid();--> statement-breakpoint
INSERT INTO "budget_categories" ("id", "name", "type", "allocated_amount")
SELECT "budget_category_id", "name", 'debt', 0 FROM "debts";--> statement-breakpoint
-- Payments that were also logged as an expense: move that expense into the debt's category.
UPDATE "transactions" AS t
SET "budget_category_id" = d."budget_category_id"
FROM "debt_payments" AS p
JOIN "debts" AS d ON d."id" = p."debt_id"
WHERE t."id" = p."transaction_id";--> statement-breakpoint
-- Other payments become transactions in the debt's category.
INSERT INTO "transactions" ("amount", "budget_category_id", "date", "description")
SELECT p."amount", d."budget_category_id", p."date", coalesce(p."note", d."name" || ' payment')
FROM "debt_payments" AS p
JOIN "debts" AS d ON d."id" = p."debt_id"
WHERE p."transaction_id" IS NULL
   OR NOT EXISTS (SELECT 1 FROM "transactions" AS t WHERE t."id" = p."transaction_id");--> statement-breakpoint
DROP TABLE "debt_payments";--> statement-breakpoint
ALTER TABLE "debts" ALTER COLUMN "budget_category_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "debts" ADD CONSTRAINT "debts_budget_category_id_unique" UNIQUE("budget_category_id");--> statement-breakpoint
ALTER TABLE "debts" ADD CONSTRAINT "debts_budget_category_id_budget_categories_id_fk" FOREIGN KEY ("budget_category_id") REFERENCES "public"."budget_categories"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "debts" DROP COLUMN "name";--> statement-breakpoint

-- 3. Where funds are held.
CREATE TYPE "public"."fund_source" AS ENUM('bank', 'cash', 'receivable');--> statement-breakpoint
ALTER TABLE "income_transactions" ADD COLUMN "source" "fund_source" DEFAULT 'bank' NOT NULL;--> statement-breakpoint

-- 4. Credit cards.
CREATE TABLE "credit_cards" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"due_day" integer NOT NULL,
	"monthly_limit" numeric(12, 2) NOT NULL,
	"opening_balance" numeric(12, 2) DEFAULT '0' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);--> statement-breakpoint
CREATE TABLE "card_payments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"card_id" uuid NOT NULL,
	"amount" numeric(12, 2) NOT NULL,
	"date" timestamp NOT NULL,
	"note" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);--> statement-breakpoint
ALTER TABLE "card_payments" ADD CONSTRAINT "card_payments_card_id_credit_cards_id_fk" FOREIGN KEY ("card_id") REFERENCES "public"."credit_cards"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transactions" ADD COLUMN "credit_card_id" uuid;--> statement-breakpoint
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_credit_card_id_credit_cards_id_fk" FOREIGN KEY ("credit_card_id") REFERENCES "public"."credit_cards"("id") ON DELETE set null ON UPDATE no action;
