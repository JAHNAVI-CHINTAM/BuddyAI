"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Gamepad2, Mic, Music2, Scissors, ShieldCheck, Sparkles } from "lucide-react";
import { HumanAvatarViewer } from "@/components/avatar3d/HumanAvatarViewer";
import { useApp } from "@/lib/app-context";

const PILLARS = [
  { icon: Mic, title: "Voice-Only Best Friend", desc: "Real-time voice conversations with lip-syncing 3D companions, multilingual detection, and zero chat bubbles.", accent: "from-violet-600 to-purple-500" },
  { icon: Sparkles, title: "Realistic 3D Humans", desc: "My Avatar and My Buddy — independent ARKit-rigged human models with live face, hair, eye, and skin customization.", accent: "from-purple-500 to-teal-500" },
  { icon: Scissors, title: "Fashion & Outfit Designer", desc: "Indian sarees, lehengas, kurtis, streetwear, Korean-inspired looks, custom colors, fabrics, and saved ensembles.", accent: "from-teal-500 to-violet-500" },
  { icon: Gamepad2, title: "15 Playable Games", desc: "AI companion mode, local 2-player, and private room-code online multiplayer with scores, rankings & achievements.", accent: "from-indigo-500 to-teal-400" },
  { icon: Music2, title: "Mood Music Lounge", desc: "14 moods, multilingual discovery links, playlists, favourites, and live Web Audio ambient soundscapes.", accent: "from-violet-500 to-fuchsia-500" },
  { icon: ShieldCheck, title: "Consent & Privacy First", desc: "Transparent AI identity, zero raw voice storage by default, and full control to view, edit, or delete memories.", accent: "from-teal-600 to-indigo-600" },
];

export default function LandingPage() {
  const { avatar, buddy } = useApp();

  return (
    <div className="min-h-screen aura-bg text-foreground overflow-x-hidden">
      <header className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 via-purple-500 to-teal-400 text-white shadow-aura">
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
            Enter Universe
          </Link>
        </div>
      </header>

      <section className="mx-auto grid max-w-7xl items-center gap-10 px-6 pb-20 pt-6 lg:grid-cols-12">
        <div className="lg:col-span-5 space-y-6">
          <span className="inline-flex items-center gap-2 rounded-full border border-violet-400/30 bg-violet-500/10 px-3.5 py-1.5 text-xs font-semibold text-violet-300">
            <Sparkles className="h-3.5 w-3.5 text-teal-300" />
            Not a chatbot. A living companion universe.
          </span>
          <h1 className="font-display text-5xl sm:text-6xl font-bold leading-[1.03] tracking-tight">
            Your world with <span className="text-gradient">{buddy.name}</span>.
          </h1>
          <p className="text-base text-muted leading-relaxed">
            Step into an atmospheric 3D space where you customize realistic human characters,
            talk naturally through multilingual voice, design outfits, play 15 games, and tune
            music to your mood.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link href="/home" className="btn-primary inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-sm font-semibold">
              Enter World <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/voice" className="btn-ghost inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-sm font-semibold">
              <Mic className="h-4 w-4 text-teal-300" /> Talk to {buddy.name}
            </Link>
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-1 pt-1 text-[11px] text-muted">
            <span>Realistic 3D Humans</span>
            <span>•</span>
            <span>Voice-Only Companion</span>
            <span>•</span>
            <span>Always Transparent AI</span>
          </div>
        </div>

        <div className="lg:col-span-7 relative">
          <div className="pointer-events-none absolute -inset-6 rounded-full bg-gradient-to-tr from-violet-600/20 via-purple-500/15 to-teal-400/20 blur-3xl" />
          <HumanAvatarViewer character={avatar} buddyCharacter={buddy} heightClass="h-[460px] sm:h-[540px]" showControls />
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 pb-24">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {PILLARS.map(({ icon: Icon, title, desc, accent }) => (
            <div key={title} className="glass-panel glass-panel-hover rounded-3xl p-6 space-y-3">
              <span className={`inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br ${accent} text-white shadow-lg`}>
                <Icon className="h-5 w-5" />
              </span>
              <h3 className="font-display text-xl font-bold">{title}</h3>
              <p className="text-xs text-muted leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-white/10 py-8 text-center text-xs text-muted">
        BuddyAI • Transparent AI Companion Universe • Consent-Based Memory • Zero Raw Voice Storage
      </footer>
    </div>
  );
}
