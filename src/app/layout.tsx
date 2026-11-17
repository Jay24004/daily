import type { Metadata } from "next";
import "./globals.css";
import { TimerProvider } from "@/components/layout/TimerContext";
import { ActiveTimerBar } from "@/components/layout/ActiveTimerBar";
import { ClientAppShell } from "@/components/layout/ClientAppShell";

export const metadata: Metadata = {
  title: "Daily Activity & Project Tracker",
  description: "Personal activity and project tracker with MCP server support",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-zinc-950 text-zinc-100 antialiased selection:bg-zinc-800 selection:text-white">
        <TimerProvider>
          <ClientAppShell>
            <ActiveTimerBar />
            <main className="p-6 max-w-7xl mx-auto">{children}</main>
          </ClientAppShell>
        </TimerProvider>
      </body>
    </html>
  );
}
