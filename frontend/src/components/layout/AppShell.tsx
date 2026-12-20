"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChevronDown,
  Gamepad2,
  Home,
  LogOut,
  Mic,
  Moon,
  Music2,
  Pause,
  Play,
  Settings,
  SkipForward,
  Sparkles,
  Sun,
  User,
} from "lucide-react";
import { useApp } from "@/lib/app-context";

const NAV_ITEMS = [
  { href: "/home", label: "World", icon: Home },
  { href: "/voice", label: "Voice", icon: Mic },
  { href: "/studio", label: "Studio", icon: Sparkles },
  { href: "/games", label: "Games", icon: Gamepad2 },
  { href: "/music", label: "Music", icon: Music2 },
];

export function AppShell({
  children,
  fullBleed = false,
}: {
  children: React.ReactNode;
  fullBleed?: boolean;
}) {
  const pathname = usePathname();
  const { theme, toggleTheme, user, buddy, logout, music, togglePlayPause, nextTrack, backendOnline } = useApp();
  const [menuOpen, setMenuOpen] = useState(false);

  const initials = (user?.preferred_name || "G").slice(0, 1).toUpperCase();

  return (
    <div className="min-h-screen aura-bg text-foreground flex flex-col">
      {/* Premium Floating Top Bar */}
      <header className="sticky top-0 z-40 px-4 pt-3 sm:px-6">
        <div className="mx-auto flex max-w-7xl items-center justify-between rounded-full glass-panel px-4 py-2 sm:px-5">
          <Link href="/home" className="flex items-center gap-2.5 group">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 via-purple-500 to-teal-400 text-white shadow-aura transition-transform group-hover:scale-105">
              <Sparkles className="h-4 w-4" />
            </span>
            <div className="leading-tight">
              <span className="font-display text-lg font-bold tracking-tight">
                Buddy<span className="text-gradient">AI</span>
              </span>
              <span className="hidden sm:block text-[9px] uppercase tracking-[0.24em] text-muted">
                Companion Universe
              </span>
            </div>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-1 rounded-full bg-black/15 dark:bg-white/[0.04] p-1 border border-white/[0.06]">
            {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
              const active = pathname === href || (href !== "/home" && pathname.startsWith(href));
              return (
                <Link
                  key={href}
                  href={href}
                  className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-medium transition-all ${
                    active
                      ? "bg-gradient-to-r from-violet-600 to-teal-600 text-white shadow-md"
                      : "text-muted hover:text-foreground hover:bg-white/[0.06]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </Link>
              );
            })}
          </nav>

          {/* Right Controls & Profile Menu */}
          <div className="flex items-center gap-2 relative">
            <span
              title={backendOnline ? "Connected to BuddyAI API" : "Local persistence fallback"}
              className="hidden lg:inline-flex items-center gap-1.5 rounded-full border border-violet-300/15 bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium text-muted"
            >
              <span className={`h-2 w-2 rounded-full ${backendOnline ? "bg-teal-400" : "bg-amber-400"}`} />
              {backendOnline ? "API Live" : "Local Mode"}
            </span>

            <button
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="flex h-9 w-9 items-center justify-center rounded-full btn-ghost text-foreground"
            >
              {theme === "dark" ? <Sun className="h-4 w-4 text-teal-300" /> : <Moon className="h-4 w-4 text-violet-600" />}
            </button>

            <button
              onClick={() => setMenuOpen((o) => !o)}
              className="flex items-center gap-2 rounded-full btn-ghost pl-1.5 pr-3 py-1 text-xs font-semibold"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-teal-400 text-[11px] font-bold text-white">
                {initials}
              </span>
              <span className="hidden sm:inline max-w-[90px] truncate">{user?.preferred_name || "Profile"}</span>
              <ChevronDown className="h-3.5 w-3.5 text-muted" />
            </button>

            {menuOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
                <div className="absolute right-0 top-12 z-50 w-56 glass-panel rounded-2xl p-2 space-y-1">
                  <div className="px-3 py-2 border-b border-white/10">
                    <p className="text-xs font-bold truncate">{user?.preferred_name || "Guest Explorer"}</p>
                    <p className="text-[11px] text-muted truncate">Buddy: {buddy.name} (AI)</p>
                  </div>
                  <Link href="/studio/avatar" onClick={() => setMenuOpen(false)} className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium hover:bg-white/10">
                    <User className="h-3.5 w-3.5 text-violet-300" /> My Avatar Studio
                  </Link>
                  <Link href="/studio/buddy" onClick={() => setMenuOpen(false)} className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium hover:bg-white/10">
                    <Sparkles className="h-3.5 w-3.5 text-teal-300" /> My Buddy Studio
                  </Link>
                  <Link href="/settings" onClick={() => setMenuOpen(false)} className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium hover:bg-white/10">
                    <Settings className="h-3.5 w-3.5 text-muted" /> Settings &amp; Privacy
                  </Link>
                  {user ? (
                    <button
                      onClick={() => { setMenuOpen(false); logout(); }}
                      className="w-full flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-rose-400 hover:bg-rose-500/10"
                    >
                      <LogOut className="h-3.5 w-3.5" /> Sign Out
                    </button>
                  ) : (
                    <Link href="/auth" onClick={() => setMenuOpen(false)} className="block text-center btn-primary rounded-xl py-2 text-xs font-semibold">
                      Sign In / Register
                    </Link>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className={`flex-1 ${fullBleed ? "" : "mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8"} pb-28 md:pb-24`}>
        {children}
      </main>

      {/* Persistent Mini Music Player */}
      {music.currentTrack && pathname !== "/music/player" && (
        <div className="fixed bottom-20 md:bottom-5 right-4 z-40 left-4 md:left-auto md:w-80">
          <div className="glass-panel flex items-center gap-3 rounded-2xl p-2.5 pr-3">
            <Link
              href="/music/player"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white shadow-md"
              style={{
                background: `linear-gradient(135deg, ${music.currentTrack.gradient[0]}, ${music.currentTrack.gradient[1]})`,
              }}
            >
              <Music2 className={`h-5 w-5 ${music.isPlaying ? "animate-pulse" : ""}`} />
            </Link>
            <div className="min-w-0 flex-1">
              <Link href="/music/player" className="block truncate text-xs font-semibold">
                {music.currentTrack.title}
              </Link>
              <p className="truncate text-[11px] text-muted">{music.currentTrack.artist}</p>
            </div>
            {music.currentTrack.playable_in_app && (
              <>
                <button
                  onClick={togglePlayPause}
                  aria-label="Play or pause"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-r from-violet-600 to-teal-500 text-white"
                >
                  {music.isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 ml-0.5" />}
                </button>
                <button onClick={nextTrack} aria-label="Next track" className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10">
                  <SkipForward className="h-3.5 w-3.5" />
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Mobile Floating Dock */}
      <nav className="fixed bottom-3 left-3 right-3 z-40 flex items-center justify-around rounded-full glass-panel px-1.5 py-1.5 md:hidden">
        {[...NAV_ITEMS, { href: "/settings", label: "More", icon: Settings }].map(({ href, label, icon: Icon }) => {
          const active = pathname === href || (href !== "/home" && pathname.startsWith(href));
          return (
            <Link
              key={href}
              href={href}
              className={`flex flex-col items-center gap-0.5 rounded-full px-2.5 py-1 text-[10px] font-medium transition ${
                active ? "bg-gradient-to-r from-violet-600 to-teal-500 text-white" : "text-muted"
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
