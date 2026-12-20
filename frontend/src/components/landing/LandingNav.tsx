"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Menu, Sparkles, X } from "lucide-react";

const NAV_LINKS = [
  { href: "#voice", label: "Voice" },
  { href: "#characters", label: "3D Avatars" },
  { href: "#fashion", label: "Fashion" },
  { href: "#games", label: "Games" },
  { href: "#music", label: "Music" },
  { href: "#how-it-works", label: "How It Works" },
  { href: "#faq", label: "FAQ" },
];

export function LandingNav() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 px-4 pt-3 sm:px-6">
      <div className="mx-auto max-w-7xl rounded-full glass-panel px-4 py-2.5 sm:px-6 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5 group">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 via-purple-500 to-teal-400 text-white shadow-aura transition-transform group-hover:scale-105">
            <Sparkles className="h-4 w-4" />
          </span>
          <span className="font-display text-xl font-bold tracking-tight">
            Buddy<span className="text-gradient">AI</span>
          </span>
        </Link>

        {/* Desktop Smooth-Scroll Links */}
        <nav aria-label="Primary" className="hidden lg:flex items-center gap-1">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="rounded-full px-3.5 py-1.5 text-xs font-medium text-muted hover:text-foreground hover:bg-white/[0.06] transition"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <Link
            href="/auth"
            className="hidden sm:inline-flex rounded-full px-4 py-2 text-xs font-semibold text-muted hover:text-foreground transition"
          >
            Sign In
          </Link>
          <Link
            href="/onboarding"
            className="hidden sm:inline-flex btn-primary rounded-full px-5 py-2 text-xs font-bold"
          >
            Enter Universe
          </Link>
          <button
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            className="lg:hidden flex h-9 w-9 items-center justify-center rounded-full btn-ghost"
          >
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {open && (
        <nav
          aria-label="Mobile navigation"
          className="lg:hidden mx-auto mt-2 max-w-7xl glass-panel rounded-3xl p-4 space-y-1"
        >
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className="block rounded-2xl px-4 py-2.5 text-sm font-medium text-muted hover:text-foreground hover:bg-white/[0.06]"
            >
              {item.label}
            </a>
          ))}
          <div className="pt-3 mt-2 border-t border-white/10 grid grid-cols-2 gap-2">
            <Link
              href="/auth"
              onClick={() => setOpen(false)}
              className="btn-ghost text-center rounded-full py-2.5 text-xs font-semibold"
            >
              Sign In
            </Link>
            <Link
              href="/onboarding"
              onClick={() => setOpen(false)}
              className="btn-primary text-center rounded-full py-2.5 text-xs font-bold"
            >
              Enter Universe
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
