"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Gamepad2, Globe2, Mic, Music2, ShieldCheck, Sparkles } from "lucide-react";
import { CompanionBot } from "@/components/companion/CompanionBot";
import { useApp } from "@/lib/app-context";

const FEATURES = [
  {
    icon: Mic,
    title: "Voice-Only Best Friend",
    desc: "Zero chat bubbles or texting screens. Talk naturally through real-time voice with your Female or Male AI bot.",
    color: "from-pink-500 to-rose-500",
  },
  {
    icon: Globe2,
    title: "Automatic Language & Slang",
    desc: "Speak English, Telugu, Hindi, Tamil, Kannada, Malayalam, Korean, Spanish, or mix them freely.",
    color: "from-violet-500 to-indigo-500",
  },
  {
    icon: Gamepad2,
    title: "Playable Multiplayer Games",
    desc: "15 real playable games — Connect Four, Tic-Tac-Toe, Chess, ColorCard, Word Chain, Trivia, and private rooms.",
    color: "from-cyan-400 to-violet-600",
  },
  {
    icon: Music2,
    title: "Mood-Based Music Lounge",
    desc: "14 moods, multilingual discovery links, and live in-app ambient soundscapes.",
    color: "from-emerald-400 to-teal-600",
  },
  {
    icon: ShieldCheck,
    title: "Consent-First & Transparent",
    desc: "Always honest that your bot is AI. No raw voice recordings saved by default; memories require your consent.",
    color: "from-fuchsia-500 to-indigo-600",
  },
  {
    icon: Sparkles,
    title: "Instant & Lightweight",
    desc: "One clean companion bot — pick Female or Male in one tap. Fast on desktop, tablet, and phone.",
    color: "from-amber-400 to-pink-500",
  },
];

export default function LandingPage() {
  const { botName, botGender, setBotGender } = useApp();

  return (
    <div className="min-h-screen aura-bg text-foreground overflow-x-hidden">
      <header className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-pink-500 via-violet-500 to-amber-400 text-white shadow-aura">
            <Sparkles className="h-5 w-5" />
          </span>
          <span className="font-display text-2xl font-bold tracking-tight">
            Buddy<span className="text-gradient">AI</span>
          </span>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/auth" className="rounded-full px-4 py-2 text-sm font-medium text-muted hover:text-foreground transition">
            Sign in
          </Link>
          <Link href="/onboarding" className="btn-primary rounded-full px-5 py-2.5 text-sm font-semibold">
            Get Started
          </Link>
        </div>
      </header>

      <section className="mx-auto grid max-w-7xl items-center gap-12 px-6 pb-20 pt-8 lg:grid-cols-12">
        <div className="lg:col-span-6 space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-pink-500/30 bg-pink-500/10 px-3.5 py-1.5 text-xs font-semibold text-pink-400">
            <Sparkles className="h-3.5 w-3.5" />
            Voice-Only AI Companion • Games • Music
          </div>

          <h1 className="font-display text-5xl sm:text-6xl lg:text-7xl font-bold leading-[1.04] tracking-tight">
            Meet your <span className="text-gradient">AI best friend</span>.
          </h1>

          <p className="max-w-xl text-base sm:text-lg text-muted leading-relaxed">
            Pick a Female or Male companion bot, talk naturally through voice in your own language,
            play 15 multiplayer games, and discover music that matches your mood.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link href="/onboarding" className="btn-primary inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-sm font-semibold">
              Start Now <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/voice" className="glass-panel inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-sm font-semibold hover:bg-white/10 transition">
              <Mic className="h-4 w-4 text-pink-400" /> Talk to {botName}
            </Link>
          </div>
        </div>

        <div className="lg:col-span-6 flex items-center justify-center">
          <div className="glass-panel rounded-[2.5rem] px-8 py-10 w-full max-w-md flex justify-center">
            <CompanionBot
              name={botName}
              gender={botGender}
              onGenderChange={setBotGender}
              showSwitcher
              size="lg"
            />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 pb-24">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, desc, color }) => (
            <div key={title} className="glass-panel rounded-3xl p-6 transition hover:-translate-y-1">
              <div className={`mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${color} text-white shadow-lg`}>
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="font-display text-xl font-bold">{title}</h3>
              <p className="mt-2 text-sm text-muted leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-white/10 py-8 text-center text-xs text-muted">
        BuddyAI • Always transparent AI companion • Consent-based memory • No raw voice storage by default
      </footer>
    </div>
  );
}
