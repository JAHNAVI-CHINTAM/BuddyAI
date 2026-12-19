"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Gamepad2,
  Home,
  Mic,
  Moon,
  Music2,
  Pause,
  Play,
  Settings,
  SkipForward,
  Sparkles,
  Sun,
  UserCheck,
} from "lucide-react";
import { useApp } from "@/lib/app-context";

const NAV_ITEMS = [
  { href: "/home", label: "World", icon: Home },
  { href: "/voice", label: "Voice", icon: Mic },
  { href: "/studio", label: "Studio", icon: Sparkles },
  { href: "/games", label: "Games", icon: Gamepad2 },
  { href: "/music", label: "Music", icon: Music2 },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AppShell({
  children,
  fullBleed = false,
}: {
  children: React.ReactNode;
  fullBleed?: boolean;
}) {
  const pathname = usePathname();
  const { theme, toggleTheme, user, buddy, music, togglePlayPause, nextTrack, backendOnline } = useApp();

  return (
    <div className="min-h-screen aura-bg text-foreground flex flex-col">
      {/* Top Luxury Bar */}
      <header className="sticky top-0 z-40 px-4 pt-3 sm:px-6">
        <div className="mx-auto flex max-w-7xl items-center justify-between rounded-full glass-panel px-4 py-2.5 sm:px-6">
          <Link href="/home" className="flex items-center gap-2.5 group">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-pink-500 via-violet-500 to-amber-400 text-white shadow-aura transition-transform group-hover:scale-105">
              <Sparkles className="h-4 w-4" />
            </span>
            <div className="leading-tight">
              <span className="font-display text-lg font-bold tracking-tight">
                Buddy<span className="text-gradient">AI</span>
              </span>
              <span className="hidden sm:block text-[10px] uppercase tracking-[0.2em] text-muted">
                AI Companion World
              </span>
            </div>
          </Link>

          {/* Desktop Center Nav */}
          <nav className="hidden md:flex items-center gap-1 rounded-full bg-black/5 dark:bg-white/5 p-1">
            {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
              const active = pathname === href || (href !== "/home" && pathname.startsWith(href));
              return (
                <Link
                  key={href}
                  href={href}
                  className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition-all ${
                    active
                      ? "bg-gradient-to-r from-pink-500/90 to-violet-600/90 text-white shadow-md"
                      : "text-muted hover:text-foreground hover:bg-black/5 dark:hover:bg-white/10"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </Link>
              );
            })}
          </nav>

          {/* Right Controls */}
          <div className="flex items-center gap-2">
            <span
              title={backendOnline ? "Connected to FastAPI backend" : "Running with local persistence fallback"}
              className="hidden lg:inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/5 dark:bg-white/5 px-2.5 py-1 text-[11px] font-medium text-muted"
            >
              <span className={`h-2 w-2 rounded-full ${backendOnline ? "bg-emerald-400" : "bg-amber-400"}`} />
              {backendOnline ? "API Live" : "Local Mode"}
            </span>

            <span className="hidden sm:inline-flex items-center gap-1 rounded-full border border-violet-500/30 bg-violet-500/10 px-2.5 py-1 text-[11px] font-medium text-violet-600 dark:text-violet-300">
              <UserCheck className="h-3 w-3" />
              {buddy.name} (AI)
            </span>

            <button
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-black/5 dark:bg-white/5 text-foreground transition hover:scale-105"
            >
              {theme === "dark" ? <Sun className="h-4 w-4 text-amber-300" /> : <Moon className="h-4 w-4 text-violet-600" />}
            </button>

            <Link
              href={user ? "/settings" : "/auth"}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-foreground/10 px-3 py-1.5 text-xs font-semibold hover:bg-foreground/15 transition"
            >
              {user ? user.preferred_name : "Sign in"}
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className={`flex-1 ${fullBleed ? "" : "mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8"} pb-28 md:pb-24`}>
        {children}
      </main>

      {/* Persistent Mini Music Player when track is loaded */}
      {music.currentTrack && pathname !== "/music/player" && (
        <div className="fixed bottom-20 md:bottom-4 right-4 z-40 left-4 md:left-auto md:w-80">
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
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-r from-pink-500 to-violet-600 text-white"
                >
                  {music.isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 ml-0.5" />}
                </button>
                <button
                  onClick={nextTrack}
                  aria-label="Next track"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-black/5 dark:bg-white/10"
                >
                  <SkipForward className="h-3.5 w-3.5" />
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Mobile Floating Dock */}
      <nav className="fixed bottom-3 left-3 right-3 z-40 flex items-center justify-around rounded-full glass-panel px-2 py-2 md:hidden">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || (href !== "/home" && pathname.startsWith(href));
          return (
            <Link
              key={href}
              href={href}
              className={`flex flex-col items-center gap-0.5 rounded-full px-3 py-1 text-[10px] font-medium transition ${
                active ? "bg-gradient-to-r from-pink-500 to-violet-600 text-white" : "text-muted"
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
