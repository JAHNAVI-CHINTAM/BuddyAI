"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Bookmark,
  Gamepad2,
  Mic,
  Music2,
  Play,
  Scissors,
  Sparkles,
  Trophy,
  User,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { HumanAvatarViewer } from "@/components/avatar3d/HumanAvatarViewer";
import { useApp } from "@/lib/app-context";

export default function HomePage() {
  const { user, avatar, buddy, savedOutfits, savedAppearances, gameHistory, music, playTrack } = useApp();
  const displayName = user?.nickname || user?.preferred_name || avatar.name || "Friend";
  const recentGames = gameHistory.slice(0, 3);
  const recentSongs = music.recentlyPlayed.slice(0, 3);
  const recentOutfits = savedOutfits.slice(0, 3);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Hero Virtual World Centerpiece */}
        <section className="grid gap-5 lg:grid-cols-12 items-stretch">
          {/* Left: Personalized Welcome + Primary Voice CTA + World Portals */}
          <div className="lg:col-span-5 glass-panel rounded-[2rem] p-6 sm:p-7 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full border border-teal-400/25 bg-teal-500/10 px-3 py-1 text-[11px] font-semibold text-teal-300">
                <span className="h-1.5 w-1.5 rounded-full bg-teal-400 animate-pulse" />
                {greeting}, {displayName}
              </div>

              <h1 className="font-display text-4xl sm:text-[42px] font-bold leading-[1.08] tracking-tight">
                Welcome back to <span className="text-gradient">{buddy.name}&apos;s</span> world.
              </h1>

              <p className="text-sm text-muted leading-relaxed">
                Your realistic 3D companion is ready for natural voice conversation, styling,
                multiplayer games, and music matched to your mood.
              </p>

              {/* Prominent Talk to Buddy CTA */}
              <div className="flex flex-wrap gap-2.5 pt-1">
                <Link
                  href="/voice"
                  className="btn-primary inline-flex items-center gap-2.5 rounded-full px-7 py-3.5 text-sm font-bold"
                >
                  <Mic className="h-4 w-4" /> Talk to {buddy.name}
                </Link>
                <Link
                  href="/studio"
                  className="btn-ghost inline-flex items-center gap-2 rounded-full px-5 py-3.5 text-sm font-semibold"
                >
                  <Scissors className="h-4 w-4 text-violet-300" /> Avatar Studio
                </Link>
              </div>
            </div>

            {/* Dual Character Quick Previews */}
            <div className="grid grid-cols-2 gap-3">
              <Link href="/studio/avatar" className="group rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] border border-violet-300/15 p-3.5 transition">
                <div className="flex items-center justify-between">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-500/20 text-violet-300">
                    <User className="h-4 w-4" />
                  </span>
                  <ArrowUpRight className="h-4 w-4 text-muted group-hover:text-violet-300" />
                </div>
                <p className="mt-2.5 text-xs font-bold truncate">My Avatar • {avatar.name}</p>
                <p className="text-[11px] text-muted">Customize face &amp; style</p>
              </Link>

              <Link href="/studio/buddy" className="group rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] border border-teal-300/15 p-3.5 transition">
                <div className="flex items-center justify-between">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-500/20 text-teal-300">
                    <Sparkles className="h-4 w-4" />
                  </span>
                  <ArrowUpRight className="h-4 w-4 text-muted group-hover:text-teal-300" />
                </div>
                <p className="mt-2.5 text-xs font-bold truncate">My Buddy • {buddy.name}</p>
                <p className="text-[11px] text-muted">AI Companion (Edit)</p>
              </Link>
            </div>
          </div>

          {/* Right: Large Animated 3D Centerpiece */}
          <div className="lg:col-span-7 relative flex flex-col">
            <HumanAvatarViewer
              character={avatar}
              buddyCharacter={buddy}
              heightClass="h-[440px] sm:h-[520px] lg:h-full lg:min-h-[500px]"
              showControls
            />
            <div className="pointer-events-none absolute top-4 left-4 flex items-center gap-2 rounded-full bg-black/45 border border-white/10 px-3 py-1 text-[11px] font-medium text-white/90 backdrop-blur-md">
              <Sparkles className="h-3 w-3 text-teal-300" />
              {avatar.name} &amp; {buddy.name} • Live 3D Stage
            </div>
          </div>
        </section>

        {/* Primary World Shortcuts */}
        <section className="grid gap-4 sm:grid-cols-3">
          <PortalCard
            href="/studio/wardrobe"
            title="Avatar & Fashion Studio"
            subtitle={`Indian sarees, lehengas, western couture & custom designer • ${savedAppearances.length} saved looks`}
            icon={Scissors}
            gradient="from-violet-600 to-purple-500"
          />
          <PortalCard
            href="/games"
            title="Games Lounge"
            subtitle={`15 playable games vs ${buddy.name}, local 2P & private rooms • ${gameHistory.length} matches`}
            icon={Gamepad2}
            gradient="from-indigo-600 to-teal-500"
          />
          <PortalCard
            href="/music"
            title="Music Lounge"
            subtitle="14 moods, multilingual discovery, playlists & live ambient soundscapes"
            icon={Music2}
            gradient="from-purple-600 to-teal-400"
          />
        </section>

        {/* Activity Strip: Recent Games, Recent Songs, Saved Outfits */}
        <section className="grid gap-4 lg:grid-cols-3">
          {/* Recently Played Games */}
          <div className="glass-panel rounded-3xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold flex items-center gap-2">
                <Trophy className="h-4 w-4 text-teal-300" /> Recent Games
              </h2>
              <Link href="/games" className="text-[11px] font-semibold text-violet-300 hover:underline">
                View all
              </Link>
            </div>
            {recentGames.length === 0 ? (
              <p className="text-xs text-muted py-4">No matches played yet. Challenge {buddy.name} in the Games Lounge!</p>
            ) : (
              <div className="space-y-2">
                {recentGames.map((g) => (
                  <Link
                    key={g.id}
                    href={`/games/${g.game_id}`}
                    className="flex items-center justify-between rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] px-3.5 py-2.5 text-xs transition"
                  >
                    <div>
                      <p className="font-semibold capitalize">{g.game_name}</p>
                      <p className="text-[11px] text-muted">vs {g.opponent} • {g.score} pts</p>
                    </div>
                    <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                      g.result === "win" ? "bg-teal-500/20 text-teal-300" : g.result === "draw" ? "bg-violet-500/20 text-violet-300" : "bg-white/10 text-muted"
                    }`}>
                      {g.result}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Recently Played Songs */}
          <div className="glass-panel rounded-3xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold flex items-center gap-2">
                <Music2 className="h-4 w-4 text-violet-300" /> Recent Songs
              </h2>
              <Link href="/music" className="text-[11px] font-semibold text-violet-300 hover:underline">
                Open Music
              </Link>
            </div>
            {recentSongs.length === 0 ? (
              <p className="text-xs text-muted py-4">Play an ambient soundscape or discover mood tracks in the Music Lounge.</p>
            ) : (
              <div className="space-y-2">
                {recentSongs.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => playTrack(t)}
                    className="w-full flex items-center gap-3 rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] px-3 py-2 text-left transition"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white" style={{ background: `linear-gradient(135deg, ${t.gradient[0]}, ${t.gradient[1]})` }}>
                      <Play className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold">{t.title}</p>
                      <p className="truncate text-[11px] text-muted">{t.artist}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Saved Outfits */}
          <div className="glass-panel rounded-3xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold flex items-center gap-2">
                <Bookmark className="h-4 w-4 text-purple-300" /> Saved Outfits
              </h2>
              <Link href="/studio/outfits" className="text-[11px] font-semibold text-violet-300 hover:underline">
                Closet
              </Link>
            </div>
            {recentOutfits.length === 0 ? (
              <p className="text-xs text-muted py-4">Save your favourite western &amp; Indian looks inside the Wardrobe or Designer.</p>
            ) : (
              <div className="space-y-2">
                {recentOutfits.map((o) => (
                  <Link
                    key={o.id}
                    href="/studio/outfits"
                    className="flex items-center gap-3 rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] px-3 py-2 transition"
                  >
                    <span
                      className="h-9 w-9 shrink-0 rounded-xl border border-white/15"
                      style={{
                        background: `linear-gradient(135deg, ${o.outfit_snapshot.indianColor || o.outfit_snapshot.dressColor || o.outfit_snapshot.topColor || "#7c3aed"}, ${o.outfit_snapshot.bottomColor || "#2dd4bf"})`,
                      }}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold">{o.outfit_name}</p>
                      <p className="truncate text-[11px] text-muted capitalize">{o.aesthetic} • {o.character_role}</p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </AppShell>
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
    <Link href={href} className="group glass-panel glass-panel-hover rounded-3xl p-5 flex items-center justify-between gap-4">
      <div className="flex items-center gap-4 min-w-0">
        <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${gradient} text-white shadow-lg`}>
          <Icon className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <h3 className="font-display text-lg font-bold truncate">{title}</h3>
          <p className="text-xs text-muted truncate">{subtitle}</p>
        </div>
      </div>
      <ArrowUpRight className="h-5 w-5 shrink-0 text-muted transition group-hover:text-teal-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
    </Link>
  );
}
