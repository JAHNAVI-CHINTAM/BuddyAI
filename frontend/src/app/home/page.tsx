"use client";

import React from "react";
import Link from "next/link";
import { ArrowUpRight, Gamepad2, Mic, Music2, Settings, Sparkles } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { CompanionBot } from "@/components/companion/CompanionBot";
import { useApp } from "@/lib/app-context";

export default function HomePage() {
  const { user, botName, botGender, setBotGender, memories } = useApp();
  const displayName = user?.nickname || user?.preferred_name || "Friend";

  return (
    <AppShell>
      <div className="space-y-8">
        <section className="grid gap-6 lg:grid-cols-12 items-center">
          <div className="lg:col-span-6 space-y-5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-pink-500/15 px-3 py-1 text-xs font-semibold text-pink-400">
              <Sparkles className="h-3.5 w-3.5" /> Welcome home, {displayName}
            </span>
            <h1 className="font-display text-4xl sm:text-5xl font-bold leading-tight tracking-tight">
              Hang out with <span className="text-gradient">{botName}</span>.
            </h1>
            <p className="text-sm sm:text-base text-muted leading-relaxed">
              Talk voice-to-voice anytime, switch between Female and Male bot mode in one tap,
              jump into 15 playable games, or cue music for your exact mood.
            </p>

            <div className="flex flex-wrap gap-3 pt-1">
              <Link href="/voice" className="btn-primary inline-flex items-center gap-2.5 rounded-full px-7 py-3.5 text-sm font-semibold">
                <Mic className="h-4 w-4" /> Talk to {botName}
              </Link>
              <Link href="/games" className="glass-panel inline-flex items-center gap-2 rounded-full px-5 py-3.5 text-sm font-semibold hover:bg-white/10 transition">
                <Gamepad2 className="h-4 w-4 text-cyan-400" /> Play Games
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-3 pt-2">
              <MiniStat label="Bot Mode" value={botGender === "female" ? "Female" : "Male"} />
              <MiniStat label="Memories" value={String(memories.length)} />
              <MiniStat label="Voice" value="Live" />
            </div>
          </div>

          <div className="lg:col-span-6 flex justify-center">
            <div className="glass-panel rounded-[2.5rem] px-8 py-9 w-full max-w-md flex justify-center">
              <CompanionBot name={botName} gender={botGender} onGenderChange={setBotGender} showSwitcher size="lg" />
            </div>
          </div>
        </section>

        <section>
          <h2 className="font-display text-2xl font-bold mb-4">Quick Launch</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <PortalCard href="/voice" title="Voice Companion" subtitle={`Talk naturally with ${botName}. Auto-detects language & slang.`} icon={Mic} gradient="from-pink-500 to-rose-600" />
            <PortalCard href="/games" title="Games Lounge" subtitle="Connect Four, Tic-Tac-Toe, Chess, ColorCard, Trivia & more." icon={Gamepad2} gradient="from-cyan-500 to-blue-600" />
            <PortalCard href="/music" title="Mood Music" subtitle="14 moods, multilingual picks & live ambient soundscapes." icon={Music2} gradient="from-emerald-500 to-teal-600" />
            <PortalCard href="/settings" title="Settings & Memory" subtitle="Change names, Female/Male bot, voice, and privacy controls." icon={Settings} gradient="from-violet-500 to-indigo-600" />
          </div>
        </section>
      </div>
    </AppShell>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="glass-panel rounded-2xl p-3 text-center">
      <div className="font-display text-lg font-bold">{value}</div>
      <div className="text-[11px] text-muted">{label}</div>
    </div>
  );
}

function PortalCard({
  href,
  title,
  subtitle,
  icon: Icon,
  gradient,
}: {
  href: string;
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  gradient: string;
}) {
  return (
    <Link href={href} className="group glass-panel rounded-3xl p-5 flex flex-col justify-between gap-4 transition hover:-translate-y-1">
      <div className="flex items-start justify-between">
        <span className={`flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br ${gradient} text-white shadow-lg`}>
          <Icon className="h-5 w-5" />
        </span>
        <ArrowUpRight className="h-5 w-5 text-muted transition group-hover:text-pink-400 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
      </div>
      <div>
        <h3 className="font-display text-xl font-bold">{title}</h3>
        <p className="mt-1 text-xs text-muted leading-relaxed">{subtitle}</p>
      </div>
    </Link>
  );
}
