import type { LucideIcon } from "lucide-react";
import {
  Bus,
  Car,
  CreditCard,
  Dumbbell,
  Gamepad2,
  Gift,
  GraduationCap,
  HandCoins,
  HeartPulse,
  Home,
  Plane,
  PiggyBank,
  Shirt,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Smartphone,
  Sparkles,
  Tv,
  Utensils,
  Wifi,
  Zap,
  Coffee,
  PawPrint,
  Baby,
  Fuel,
  Laptop,
  Landmark,
  Banknote,
  Hourglass,
} from "lucide-react";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* Category look & feel                                                */
/* ------------------------------------------------------------------ */

const TYPE_ICONS: Record<string, LucideIcon> = {
  expense: ShoppingBag,
  savings: PiggyBank,
  insurance: ShieldCheck,
  other: Sparkles,
  debt: CreditCard,
};

// First match wins, so more specific words come first.
const KEYWORD_ICONS: [RegExp, LucideIcon][] = [
  [/laptop|computer|macbook|gadget|\bpc\b|ipad|tablet/i, Laptop],
  [/internet|wifi|pldt|globe|converge|fiber/i, Wifi],
  [/load|phone|mobile|data/i, Smartphone],
  [/electric|utilit|meralco|power|water|bill/i, Zap],
  [/grocer|market|supermarket/i, ShoppingCart],
  [/dine|lunch|dinner|breakfast|food|eat|resto|meal/i, Utensils],
  [/coffee|cafe|milk ?tea|drink/i, Coffee],
  [/subscri|netflix|spotify|stream|youtube/i, Tv],
  [/school|tuition|educat|book|course/i, GraduationCap],
  [/installment|amex|credit|card|loan|debt|payment/i, CreditCard],
  [/contribut|sss|philhealth|pag-?ibig|tithe|donat|charity/i, HandCoins],
  [/rent|house|home|condo|sofa|furniture/i, Home],
  [/gas|fuel|diesel/i, Fuel],
  [/car|parking|toll/i, Car],
  [/transpo|commute|grab|fare|bus|train|jeep/i, Bus],
  [/travel|trip|vacation|flight/i, Plane],
  [/health|medic|doctor|pharma|hospital|dental/i, HeartPulse],
  [/gym|fitness|sport/i, Dumbbell],
  [/game|gaming|steam|hobby/i, Gamepad2],
  [/cloth|shirt|apparel|fashion/i, Shirt],
  [/gift|birthday|christmas/i, Gift],
  [/pet|dog|cat|vet/i, PawPrint],
  [/baby|kid|child/i, Baby],
  [/shop|lazada|shopee|online/i, ShoppingBag],
  [/sav|emergency|fund/i, PiggyBank],
  [/insur/i, ShieldCheck],
];

const BUBBLES = [
  "bg-violet-100 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300",
  "bg-pink-100 text-pink-600 dark:bg-pink-500/15 dark:text-pink-300",
  "bg-amber-100 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300",
  "bg-sky-100 text-sky-600 dark:bg-sky-500/15 dark:text-sky-300",
  "bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300",
  "bg-fuchsia-100 text-fuchsia-600 dark:bg-fuchsia-500/15 dark:text-fuchsia-300",
  "bg-orange-100 text-orange-600 dark:bg-orange-500/15 dark:text-orange-300",
  "bg-indigo-100 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300",
];

function hash(text: string) {
  let h = 0;
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) | 0;
  return Math.abs(h);
}

/** Icon + color for a category: guessed from its name, falling back to its type. */
export function categoryLook(name: string, type: string) {
  const icon =
    KEYWORD_ICONS.find(([re]) => re.test(name))?.[1] ??
    TYPE_ICONS[type] ??
    Sparkles;
  const bubble = BUBBLES[hash(name.toLowerCase()) % BUBBLES.length];
  return { icon, bubble };
}

export function CategoryIcon({
  name,
  type,
  className,
}: {
  name: string;
  type: string;
  className?: string;
}) {
  const { icon: Icon, bubble } = categoryLook(name, type);
  return (
    <div
      className={cn(
        "flex size-11 shrink-0 items-center justify-center rounded-2xl transition-transform group-hover:-rotate-6 group-hover:scale-110",
        bubble,
        className
      )}
      aria-hidden
    >
      <Icon className="size-5" />
    </div>
  );
}

/** Icon, colors and blurb for where funds are held. */
export const FUND_SOURCE_LOOK: Record<
  string,
  { icon: LucideIcon; bubble: string; bar: string; hint: string }
> = {
  bank: {
    icon: Landmark,
    bubble: "bg-sky-100 text-sky-600 dark:bg-sky-500/15 dark:text-sky-300",
    bar: "bg-sky-500",
    hint: "In your accounts",
  },
  cash: {
    icon: Banknote,
    bubble: "bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300",
    bar: "bg-emerald-500",
    hint: "On hand",
  },
  receivable: {
    icon: Hourglass,
    bubble: "bg-amber-100 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300",
    bar: "bg-amber-400",
    hint: "Still owed to you",
  },
};

/* ------------------------------------------------------------------ */
/* Page header                                                          */
/* ------------------------------------------------------------------ */

export function PageHeader({
  title,
  subtitle,
  icon: Icon,
  actions,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  icon?: LucideIcon;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex animate-in flex-col gap-4 fade-in slide-in-from-bottom-2 duration-500 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3">
        {Icon && (
          <div className="flex size-12 shrink-0 animate-float items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-500 text-white shadow-lg shadow-violet-500/30">
            <Icon className="size-6" />
          </div>
        )}
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            {title}
          </h1>
          {subtitle && (
            <p className="text-sm text-muted-foreground sm:text-base">
              {subtitle}
            </p>
          )}
        </div>
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Progress                                                             */
/* ------------------------------------------------------------------ */

export function FunProgress({
  spent,
  total,
  className,
}: {
  spent: number;
  total: number;
  className?: string;
}) {
  const ratio = total > 0 ? spent / total : spent > 0 ? 1.01 : 0;
  const pct = Math.min(100, ratio * 100);
  const fill =
    ratio > 1
      ? "from-rose-500 to-red-500"
      : ratio >= 0.8
        ? "from-amber-400 to-orange-500"
        : "from-violet-500 to-fuchsia-500";

  return (
    <div
      className={cn(
        "h-3 w-full overflow-hidden rounded-full bg-muted",
        className
      )}
      role="progressbar"
      aria-valuenow={Math.round(ratio * 100)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={cn(
          "h-full origin-left animate-grow rounded-full bg-gradient-to-r transition-[width] duration-700",
          fill
        )}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

/** Progress toward something good (paying off, saving up): turns green when complete. */
export function GoalProgress({
  value,
  goal,
  className,
}: {
  value: number;
  goal: number;
  className?: string;
}) {
  const ratio = goal > 0 ? value / goal : 0;
  const pct = Math.max(0, Math.min(100, ratio * 100));
  const done = goal > 0 && ratio >= 1;
  return (
    <div
      className={cn("h-3 w-full overflow-hidden rounded-full bg-muted", className)}
      role="progressbar"
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={cn(
          "h-full origin-left animate-grow rounded-full bg-gradient-to-r transition-[width] duration-700",
          done ? "from-emerald-400 to-teal-500" : "from-violet-500 to-fuchsia-500"
        )}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Empty state                                                          */
/* ------------------------------------------------------------------ */

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center rounded-3xl border-2 border-dashed border-primary/20 bg-accent/30 px-6 py-12 text-center">
      <div className="mb-4 flex size-16 animate-float items-center justify-center rounded-3xl bg-gradient-to-br from-violet-200 to-fuchsia-200 text-violet-700 dark:from-violet-500/30 dark:to-fuchsia-500/30 dark:text-violet-200">
        <Icon className="size-8" />
      </div>
      <p className="font-display text-lg font-semibold">{title}</p>
      {description && (
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">
          {description}
        </p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Loader                                                               */
/* ------------------------------------------------------------------ */

export function FunLoader({ label = "Loading..." }: { label?: string }) {
  return (
    <div className="flex min-h-[40vh] items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <div className="flex items-end gap-1.5" aria-hidden>
          {[0, 150, 300].map((delay) => (
            <span
              key={delay}
              className="size-3.5 animate-bounce rounded-full bg-gradient-to-br from-violet-500 to-fuchsia-500"
              style={{ animationDelay: `${delay}ms` }}
            />
          ))}
        </div>
        <p className="font-display text-sm text-muted-foreground">{label}</p>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Surface for list rows                                                */
/* ------------------------------------------------------------------ */

export const rowClass =
  "group flex flex-col gap-3 rounded-2xl border bg-card px-3 py-3 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-lg hover:shadow-violet-500/10 sm:flex-row sm:items-center sm:gap-4 sm:px-4";

export const cardClass =
  "rounded-3xl border-violet-100 bg-card/90 shadow-sm shadow-violet-500/5 backdrop-blur dark:border-white/10";
