import type { Metadata } from "next";
import "./globals.css";
import { AppProvider } from "@/lib/app-context";

export const metadata: Metadata = {
  title: "BuddyAI — Your Immersive AI Companion Universe",
  description:
    "Create realistic 3D human avatars, customize your AI best friend, talk naturally through real-time multilingual voice, design outfits, play 15 multiplayer games, and discover mood-based music.",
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
