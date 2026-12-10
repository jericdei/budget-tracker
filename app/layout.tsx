import type { Metadata, Viewport } from "next";
import { DM_Sans, Fredoka } from "next/font/google";
import "./globals.css";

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

          {children}
        </div>
      </body>
    </html>
  );
}
