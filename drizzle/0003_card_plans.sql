CREATE TYPE "public"."card_plan_kind" AS ENUM('installment', 'subscription');--> statement-breakpoint
CREATE TABLE "card_plans" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"card_id" uuid NOT NULL,
	"name" text NOT NULL,
	"kind" "card_plan_kind" NOT NULL,
	"monthly_amount" numeric(12, 2) NOT NULL,
	"total_months" integer,
	"paid_before" integer DEFAULT 0 NOT NULL,
	"budget_category_id" uuid,
	"ended_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "transactions" ADD COLUMN "card_plan_id" uuid;--> statement-breakpoint
ALTER TABLE "card_plans" ADD CONSTRAINT "card_plans_card_id_credit_cards_id_fk" FOREIGN KEY ("card_id") REFERENCES "public"."credit_cards"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "card_plans" ADD CONSTRAINT "card_plans_budget_category_id_budget_categories_id_fk" FOREIGN KEY ("budget_category_id") REFERENCES "public"."budget_categories"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_card_plan_id_card_plans_id_fk" FOREIGN KEY ("card_plan_id") REFERENCES "public"."card_plans"("id") ON DELETE set null ON UPDATE no action;