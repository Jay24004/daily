import type { Metadata, Viewport } from "next";
import "./globals.css";
import { TimerProvider } from "@/components/layout/TimerContext";
import { ActiveTimerBar } from "@/components/layout/ActiveTimerBar";
import { ClientAppShell } from "@/components/layout/ClientAppShell";

const siteUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

export const viewport: Viewport = {
  themeColor: "#09090b",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  colorScheme: "dark",
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Daily Tracker | Personal Activity & Projects",
    template: "%s | Daily Tracker",
  },
  description:
    "Fast, minimal personal activity tracking and project management app with cross-project Today's Work and Model Context Protocol (MCP) server integration.",
  applicationName: "Daily Tracker",
  authors: [{ name: "Personal User" }],
  generator: "Next.js 15",
  keywords: [
    "activity tracker",
    "project management",
    "todo",
    "kanban board",
    "mcp server",
    "model context protocol",
    "time tracking",
    "personal productivity",
  ],
  icons: {
    icon: [
      {
        url: "/icon.svg",
        type: "image/svg+xml",
      },
    ],
    shortcut: "/icon.svg",
    apple: "/icon.svg",
  },
  manifest: "/manifest.json",
  openGraph: {
    title: "Daily Tracker | Personal Activity & Projects",
    description:
      "Personal activity tracking with customizable Kanban stages, cross-project Today's Work, and MCP chatbot support.",
    siteName: "Daily Tracker",
    type: "website",
    locale: "en_US",
    url: siteUrl,
  },
  twitter: {
    card: "summary",
    title: "Daily Tracker",
    description: "Personal activity and project tracker with MCP server support",
  },
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <head>
        <link rel="icon" href="/icon.svg" type="image/svg+xml" />
      </head>
      <body className="min-h-screen bg-zinc-950 text-zinc-100 antialiased selection:bg-zinc-800 selection:text-white">
        <TimerProvider>
          <ClientAppShell>
            <ActiveTimerBar />
            <main className="p-3.5 sm:p-5 md:p-6 pb-20 md:pb-6 max-w-[1600px] w-full mx-auto">{children}</main>
          </ClientAppShell>
        </TimerProvider>
      </body>
    </html>
  );
}
