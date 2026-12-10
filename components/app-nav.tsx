"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PiggyBank, Receipt, LayoutDashboard } from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/", label: "Home", icon: LayoutDashboard },
  { href: "/budget", label: "Budget", icon: PiggyBank },
  { href: "/transactions", label: "Transactions", icon: Receipt },
];

/** Desktop: pill-shaped nav in the header. */
export function AppNav() {
  const pathname = usePathname();
  return (
    <nav className="hidden gap-1 rounded-full border border-violet-100 bg-card/70 p-1 shadow-sm sm:flex dark:border-white/10">
      {navItems.map((item) => {
        const isActive = pathname === item.href;
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-all",
              isActive
                ? "bg-gradient-to-br from-violet-500 to-fuchsia-500 text-white shadow-md shadow-violet-500/30"
                : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
            )}
          >
            <Icon className="size-4 shrink-0" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Mobile: app-style bottom tab bar. */
export function MobileTabBar() {
  const pathname = usePathname();
  return (
    <nav className="fixed inset-x-3 bottom-3 z-30 flex justify-around rounded-3xl border border-violet-100 bg-card/85 p-1.5 shadow-xl shadow-violet-500/15 backdrop-blur-xl sm:hidden dark:border-white/10 pb-[max(0.375rem,env(safe-area-inset-bottom))]">
      {navItems.map((item) => {
        const isActive = pathname === item.href;
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "flex flex-1 flex-col items-center gap-0.5 rounded-2xl py-2 text-[11px] font-semibold transition-all active:scale-95",
              isActive
                ? "bg-gradient-to-br from-violet-500 to-fuchsia-500 text-white shadow-md shadow-violet-500/30"
                : "text-muted-foreground"
            )}
          >
            <Icon className={cn("size-5", isActive && "animate-pop")} />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
