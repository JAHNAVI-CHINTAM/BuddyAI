import type { Metadata } from "next";
import "./globals.css";
import { AppProvider } from "@/lib/app-context";

export const metadata: Metadata = {
  title: "BuddyAI — Voice-Only AI Companion",
  description:
    "Your personal Female or Male AI companion bot with natural voice conversations, automatic multilingual adaptation, 15 playable games, and mood-based music.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className="font-sans antialiased">
        <AppProvider>{children}</AppProvider>
      </body>
    </html>
  );
}
