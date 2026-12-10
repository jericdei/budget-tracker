export const BUDGET_TYPE_LABELS: Record<string, string> = {
  expense: "Expense",
  savings: "Savings",
  insurance: "Insurance",
  other: "Other",
  debt: "Debt",
};

/** Types you can pick for a category by hand. Debt categories are created from the Debts page. */
export const SELECTABLE_BUDGET_TYPES = Object.entries(BUDGET_TYPE_LABELS).filter(
  ([value]) => value !== "debt"
);

export const FUND_SOURCE_LABELS = {
  bank: "Bank",
  cash: "Cash",
  receivable: "Receivable",
} as const;

export const FUND_SOURCES = Object.keys(FUND_SOURCE_LABELS) as (keyof typeof FUND_SOURCE_LABELS)[];
