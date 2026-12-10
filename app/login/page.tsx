import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Wallet } from "lucide-react";
import { isAuthEnabled, safeNextPath } from "@/lib/auth";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Unlock · Bebecorn Finance" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  if (!isAuthEnabled()) redirect("/");
  const { next } = await searchParams;

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm animate-in rounded-[2rem] border border-violet-100 bg-card/90 p-7 shadow-2xl shadow-violet-500/15 backdrop-blur-xl fade-in zoom-in-95 duration-500 dark:border-white/10">
        <div className="mb-6 flex flex-col items-center text-center">
          <span className="mb-4 flex size-16 animate-float items-center justify-center rounded-3xl bg-gradient-to-br from-violet-500 to-fuchsia-500 text-white shadow-lg shadow-violet-500/30">
            <Wallet className="size-8" />
          </span>
          <h1 className="text-2xl font-semibold">
            Bebecorn{" "}
            <span className="bg-gradient-to-r from-violet-600 to-fuchsia-500 bg-clip-text text-transparent dark:from-violet-300 dark:to-fuchsia-300">
              Finance
            </span>
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Enter the password to peek at the money.
          </p>
        </div>
        <LoginForm next={safeNextPath(next)} />
      </div>
    </main>
  );
}
