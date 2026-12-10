import type { Metadata, Viewport } from "next";
import { DM_Sans, Fredoka } from "next/font/google";
import Link from "next/link";
import { Wallet } from "lucide-react";
import "./globals.css";
import { AppNav, MobileTabBar } from "@/components/app-nav";

export const dynamic = "force-dynamic";

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const fredoka = Fredoka({
  variable: "--font-fredoka",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Bebecorn Finance",
  description: "Track funds, plan your budget, and manage expenses",
};

export const viewport: Viewport = {
  themeColor: "#7c3aed",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${dmSans.variable} ${fredoka.variable} overflow-x-hidden font-sans antialiased`}
      >
        <div className="relative min-h-screen">
          {/* Soft purple blobs in the background */}
          <div
            aria-hidden
            className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
          >
            <div className="absolute -top-32 -left-24 size-96 rounded-full bg-violet-300/40 blur-3xl dark:bg-violet-700/25" />
            <div className="absolute top-1/3 -right-32 size-[28rem] rounded-full bg-fuchsia-300/30 blur-3xl dark:bg-fuchsia-700/20" />
            <div className="absolute -bottom-40 left-1/4 size-96 rounded-full bg-indigo-300/30 blur-3xl dark:bg-indigo-700/20" />
          </div>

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
              <AppNav />
            </div>
          </header>

          <main className="mx-auto max-w-5xl px-4 pt-6 pb-28 sm:pt-8 md:pb-12">
            {children}
          </main>

          <MobileTabBar />
        </div>
      </body>
    </html>
  );
}
