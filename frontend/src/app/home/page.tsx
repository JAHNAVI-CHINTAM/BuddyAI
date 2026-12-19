"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Gamepad2,
  Mic,
  Music2,
  Palette,
  Scissors,
  Sparkles,
  UserCircle2,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { HumanAvatarViewer } from "@/components/avatar3d/HumanAvatarViewer";
import { useApp } from "@/lib/app-context";

export default function HomePage() {
  const { user, avatar, buddy, savedOutfits, memories } = useApp();
  const displayName = user?.nickname || user?.preferred_name || avatar.name || "Friend";

  return (
    <AppShell>
      <div className="space-y-8">
        {/* Hero Twin World Stage */}
        <section className="grid gap-6 lg:grid-cols-12 items-center">
          <div className="lg:col-span-5 space-y-5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-pink-500/15 px-3 py-1 text-xs font-semibold text-pink-400">
              <Sparkles className="h-3.5 w-3.5" /> Welcome home, {displayName}
            </span>
            <h1 className="font-display text-4xl sm:text-5xl font-bold leading-tight tracking-tight">
              Your world with <span className="text-gradient">{buddy.name}</span>.
            </h1>
            <p className="text-sm sm:text-base text-muted leading-relaxed">
              Talk voice-to-voice anytime, dress up both characters in custom fashion, jump into
              live multiplayer games, or cue music that fits your exact mood.
            </p>

            {/* Primary Voice CTA */}
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                href="/voice"
                className="btn-primary inline-flex items-center gap-2.5 rounded-full px-7 py-3.5 text-sm font-semibold"
              >
                <Mic className="h-4 w-4" /> Talk to {buddy.name}
              </Link>
              <Link
                href="/studio/wardrobe"
                className="glass-panel inline-flex items-center gap-2 rounded-full px-5 py-3.5 text-sm font-semibold hover:bg-white/10 transition"
              >
                <Palette className="h-4 w-4 text-violet-400" /> Style Outfits
              </Link>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-3 gap-3 pt-2">
              <MiniStat label="Saved Looks" value={String(savedOutfits.length)} />
              <MiniStat label="Approved Memories" value={String(memories.length)} />
              <MiniStat label="Mode" value="Voice Only" />
            </div>
          </div>

          <div className="lg:col-span-7">
            <HumanAvatarViewer
              character={avatar}
              buddyCharacter={buddy}
              heightClass="h-[420px] sm:h-[490px]"
              showControls
            />
          </div>
        </section>

        {/* World Portals */}
        <section>
          <h2 className="font-display text-2xl font-bold mb-4">Explore Your World</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <PortalCard
              href="/voice"
              title="Voice Companion"
              subtitle={`Natural real-time voice with ${buddy.name} (AI). Auto-detects language & slang.`}
              icon={Mic}
              gradient="from-pink-500 to-rose-600"
            />
            <PortalCard
              href="/studio/avatar"
              title="My Avatar Creator"
              subtitle="Refine face shape, skin tone, eyes, hair textures, glam makeup & body silhouette."
              icon={UserCircle2}
              gradient="from-violet-500 to-indigo-600"
            />
            <PortalCard
              href="/studio/buddy"
              title="My Buddy Creator"
              subtitle={`Independently customize ${buddy.name}'s realistic 3D look, pose & expression.`}
              icon={Sparkles}
              gradient="from-fuchsia-500 to-purple-600"
            />
            <PortalCard
              href="/studio/designer"
              title="Custom Outfit Designer"
              subtitle="Create custom colors, patterns, fabrics, sleeves, necklines & embroidery."
              icon={Scissors}
              gradient="from-amber-400 to-pink-500"
            />
            <PortalCard
              href="/games"
              title="Multiplayer Games"
              subtitle="Play Chess-style, Connect Four, Tic-Tac-Toe, Checkers, ColorCard, Word Chain & more."
              icon={Gamepad2}
              gradient="from-cyan-500 to-blue-600"
            />
            <PortalCard
              href="/music"
              title="Mood Music Lounge"
              subtitle="14 moods, multilingual picks & soothing live ambient soundscapes."
              icon={Music2}
              gradient="from-emerald-500 to-teal-600"
            />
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
