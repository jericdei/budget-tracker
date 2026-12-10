import Link from "next/link";
import { LockKeyhole, Wallet } from "lucide-react";
import { AppNav, MobileTabBar } from "@/components/app-nav";
import { Button } from "@/components/ui/button";
import { isAuthEnabled } from "@/lib/auth";
import { logout } from "@/app/login/actions";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="sticky top-0 z-20 border-b border-violet-100/80 bg-background/70 backdrop-blur-xl dark:border-white/10">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
          <Link href="/" className="group flex items-center gap-2.5">
            <span className="flex size-10 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-500 text-white shadow-md shadow-violet-500/30 transition-transform group-hover:-rotate-12 group-hover:scale-110">
              <Wallet className="size-5" />
            </span>
            <span className="font-display text-xl font-semibold tracking-tight">
              Bebecorn{" "}
              <span className="bg-gradient-to-r from-violet-600 to-fuchsia-500 bg-clip-text text-transparent dark:from-violet-300 dark:to-fuchsia-300">
                Finance
              </span>
            </span>
          </Link>
          <div className="flex items-center gap-2">
            <AppNav />
            {isAuthEnabled() && (
              <form action={logout}>
                <Button
                  type="submit"
                  variant="ghost"
                  size="icon"
                  className="text-muted-foreground hover:text-foreground"
                  aria-label="Lock app"
                  title="Lock"
                >
                  <LockKeyhole className="size-4" />
                </Button>
              </form>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 pt-6 pb-28 sm:pt-8 md:pb-12">{children}</main>

      <MobileTabBar />
    </>
  );
}
