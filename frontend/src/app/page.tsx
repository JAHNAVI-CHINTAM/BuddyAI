"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Gamepad2,
  Mic,
  Music2,
  Scissors,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { HumanAvatarViewer } from "@/components/avatar3d/HumanAvatarViewer";
import { useApp } from "@/lib/app-context";

const FEATURES = [
  {
    icon: Mic,
    title: "Voice-Only Best Friend",
    desc: "Zero chat bubbles or texting screens. Talk naturally through real-time voice with automatic language & slang adaptation.",
    color: "from-pink-500 to-rose-500",
  },
  {
    icon: Sparkles,
    title: "Realistic 3D Avatars",
    desc: "Customize both My Avatar and My Buddy — face shape, skin undertone, hair textures, glam makeup, poses, and expressions.",
    color: "from-violet-500 to-indigo-500",
  },
  {
    icon: Scissors,
    title: "Fashion & Outfit Designer",
    desc: "Style streetwear, old money, quiet luxury, Y2K, and Indian sarees or lehengas. Design custom fabrics, patterns, and embroidery.",
    color: "from-amber-400 to-pink-500",
  },
  {
    icon: Gamepad2,
    title: "Multiplayer Gaming World",
    desc: "Play Chess-style strategy, Connect Four, Tic-Tac-Toe, Checkers, ColorCard, Word Chain, and party games vs AI or friends.",
    color: "from-cyan-400 to-violet-600",
  },
  {
    icon: Music2,
    title: "Mood-Based Music",
    desc: "Tell your companion how you feel and discover Telugu, Hindi, Tamil, Korean, and global tracks plus live ambient soundscapes.",
    color: "from-emerald-400 to-teal-600",
  },
  {
    icon: ShieldCheck,
    title: "Consent-First & Transparent",
    desc: "Always honest that your buddy is AI. No raw voice recordings saved by default, and memories only exist with your explicit consent.",
    color: "from-fuchsia-500 to-indigo-600",
  },
];

export default function LandingPage() {
  const { avatar, buddy } = useApp();

  return (
    <div className="min-h-screen aura-bg text-foreground overflow-x-hidden">
      {/* Top Minimal Nav */}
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
            Enter World
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <section className="mx-auto grid max-w-7xl items-center gap-10 px-6 pb-20 pt-8 lg:grid-cols-12">
        <div className="lg:col-span-6 space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-pink-500/30 bg-pink-500/10 px-3.5 py-1.5 text-xs font-semibold text-pink-400">
            <Sparkles className="h-3.5 w-3.5" />
            Not a chatbot. A living AI companion world.
          </div>

          <h1 className="font-display text-5xl sm:text-6xl lg:text-7xl font-bold leading-[1.04] tracking-tight">
            Meet your{" "}
            <span className="text-gradient">AI best friend</span>{" "}
            in 3D &amp; voice.
          </h1>

          <p className="max-w-xl text-base sm:text-lg text-muted leading-relaxed">
            Create realistic human avatars, customize your companion&apos;s style and personality,
            talk naturally through voice with automatic multilingual adaptation, design custom
            fashion, play multiplayer games, and discover music for every mood.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href="/onboarding"
              className="btn-primary inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-sm font-semibold"
            >
              Create Your World <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/voice"
              className="glass-panel inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-sm font-semibold hover:bg-white/10 transition"
            >
              <Mic className="h-4 w-4 text-pink-400" /> Launch Voice Companion
            </Link>
          </div>

          <div className="flex flex-wrap items-center gap-6 pt-3 text-xs text-muted">
            <span>Voice-Only • Zero Chat Bubbles</span>
            <span>English • Telugu • Hindi • Tamil • Korean+</span>
            <span>Always transparent AI</span>
          </div>
        </div>

        {/* Live 3D Twin Stage */}
        <div className="lg:col-span-6 relative">
          <div className="absolute -inset-6 rounded-full bg-gradient-to-tr from-pink-500/20 via-violet-500/20 to-amber-400/20 blur-3xl pointer-events-none" />
          <HumanAvatarViewer
            character={avatar}
            buddyCharacter={buddy}
            heightClass="h-[440px] sm:h-[520px]"
            showControls
          />
          <div className="mt-3 flex items-center justify-between px-2 text-xs text-muted">
            <span>Live interactive 3D preview — {avatar.name} &amp; {buddy.name}</span>
            <Link href="/studio/avatar" className="text-pink-400 font-semibold hover:underline">
              Customize Characters →
            </Link>
          </div>
        </div>
      </section>

      {/* Feature Editorial Grid */}
      <section className="mx-auto max-w-7xl px-6 pb-24">
        <div className="mb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-pink-400">Inside BuddyAI</p>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight">
              Fashion studio meets gaming lounge meets voice AI.
            </h2>
          </div>
          <Link href="/home" className="text-sm font-semibold text-violet-400 hover:underline">
            Explore the full world →
          </Link>
        </div>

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

      {/* Footer */}
      <footer className="border-t border-white/10 py-8 text-center text-xs text-muted">
        BuddyAI • Always transparent AI companion • Consent-based personalization • No raw voice storage by default
      </footer>
    </div>
  );
}
