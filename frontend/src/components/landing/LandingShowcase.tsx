"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Gamepad2,
  Globe2,
  Mic,
  Music2,
  Pause,
  Play,
  Scissors,
  Sparkles,
  User,
} from "lucide-react";
import { LazyAvatarStage } from "@/components/avatar3d/LazyAvatarStage";
import { useApp } from "@/lib/app-context";
import { LOCAL_MUSIC_TRACKS, MOODS } from "@/lib/music-catalog";

/* Illustrated fashion silhouette cards (Indian & Western) for rich visual previews */
const FASHION_SHOWCASE = [
  {
    name: "Royal Kanchipuram Saree",
    style: "Indian Traditional",
    palette: ["#881337", "#d97706", "#fef3c7"],
    motif: "saree",
    category: "indian",
  },
  {
    name: "Zardozi Mirror Lehenga",
    style: "Festive Couture",
    palette: ["#581c87", "#fbbf24", "#e9d5ff"],
    motif: "lehenga",
    category: "indian",
  },
  {
    name: "Lucknowi Chikankari Kurti",
    style: "Minimalist Ethnic",
    palette: ["#0f766e", "#f0fdfa", "#99f6e4"],
    motif: "kurti",
    category: "indian",
  },
  {
    name: "Midnight Velvet Gown",
    style: "Evening Luxury",
    palette: ["#312e81", "#c4b5fd", "#2dd4bf"],
    motif: "gown",
    category: "western",
  },
  {
    name: "Seoul Tailored Blazer Set",
    style: "Korean-Inspired",
    palette: ["#1e1b4b", "#94a3b8", "#f8fafc"],
    motif: "blazer",
    category: "western",
  },
  {
    name: "Cloud Streetwear Hoodie",
    style: "Streetwear",
    palette: ["#4c1d95", "#2dd4bf", "#f5f3ff"],
    motif: "hoodie",
    category: "western",
  },
];

const FEATURED_GAMES = [
  { id: "connect-four", name: "Connect Four", emoji: "🔴", grad: "from-violet-600/80 to-purple-950/90" },
  { id: "tic-tac-toe", name: "Tic-Tac-Toe", emoji: "❌", grad: "from-indigo-600/80 to-violet-950/90" },
  { id: "chess", name: "Chess", emoji: "♟️", grad: "from-slate-700/85 to-violet-950/90" },
  { id: "ludo", name: "Ludo Star Race", emoji: "🎲", grad: "from-teal-600/80 to-indigo-950/90" },
  { id: "colorcard", name: "ColorCard", emoji: "🃏", grad: "from-purple-600/80 to-teal-800/90" },
  { id: "memory-match", name: "Memory Match", emoji: "🧠", grad: "from-fuchsia-700/80 to-indigo-950/90" },
  { id: "trivia", name: "Trivia Battles", emoji: "🏆", grad: "from-violet-700/80 to-cyan-900/90" },
  { id: "word-chain", name: "Word Chain", emoji: "🔤", grad: "from-teal-700/80 to-violet-950/90" },
];

const LANG_SAMPLES = [
  { name: "English", sample: "Hey! Want to talk about your day, style an outfit, or play a quick game?" },
  { name: "Telugu + English", sample: "Ela unnav mama? Ee roju peaceful Telugu songs vinadama?" },
  { name: "Hindi + English", sample: "Arre yaar, aaj kya vibe hai — game khelein ya music sunein?" },
  { name: "Tamil + English", sample: "Machan epdi iruka? Chill vibes venuma illa trivia battle ah?" },
  { name: "Korean", sample: "Annyeong! 오늘 기분 어때요? Want to try a cozy K-style look?" },
  { name: "Spanish", sample: "¡Hola! Qué buena vibra hoy — ¿música o una partida?" },
];

function GarmentSilhouette({ motif, palette }: { motif: string; palette: string[] }) {
  const [c1, c2, c3] = palette;
  return (
    <svg viewBox="0 0 160 140" className="w-28 h-28 drop-shadow-xl" aria-hidden="true">
      <defs>
        <linearGradient id={`g-${motif}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={c1} />
          <stop offset="100%" stopColor={c2} />
        </linearGradient>
      </defs>
      {motif === "saree" && (
        <g>
          <path d="M58 24 L102 24 L112 52 L98 124 L48 124 L56 54 Z" fill={`url(#g-${motif})`} stroke={c3} strokeWidth="2" />
          <path d="M56 26 L108 82 L94 94 L46 44 Z" fill={c2} opacity="0.9" />
          <line x1="50" y1="114" x2="100" y2="114" stroke={c3} strokeWidth="4" />
        </g>
      )}
      {motif === "lehenga" && (
        <g>
          <path d="M62 24 L98 24 L96 48 L64 48 Z" fill={c1} stroke={c2} strokeWidth="2" />
          <path d="M64 56 L96 56 L124 126 L36 126 Z" fill={`url(#g-${motif})`} stroke={c3} strokeWidth="2" />
          <path d="M40 116 Q80 106 120 116" stroke={c2} strokeWidth="4" fill="none" />
        </g>
      )}
      {motif === "kurti" && (
        <g>
          <path d="M60 22 L100 22 L120 50 L108 58 L98 44 L104 120 L56 120 L62 44 L52 58 L40 50 Z" fill={`url(#g-${motif})`} stroke={c3} strokeWidth="2" />
          <line x1="80" y1="28" x2="80" y2="62" stroke={c3} strokeWidth="3" strokeDasharray="3 3" />
        </g>
      )}
      {motif === "gown" && (
        <g>
          <path d="M64 26 L96 26 L94 56 L122 126 L38 126 L66 56 Z" fill={`url(#g-${motif})`} stroke={c3} strokeWidth="1.5" />
          <path d="M64 56 Q80 62 96 56" stroke={c3} strokeWidth="2" fill="none" />
        </g>
      )}
      {motif === "blazer" && (
        <g>
          <path d="M54 24 L106 24 L124 56 L112 62 L102 44 L104 114 L56 114 L58 44 L48 62 L36 56 Z" fill={`url(#g-${motif})`} stroke={c3} strokeWidth="1.5" />
          <path d="M68 24 L80 66 L92 24" fill={c3} opacity="0.85" />
        </g>
      )}
      {motif === "hoodie" && (
        <g>
          <path d="M62 20 Q80 8 98 20 L124 50 L110 62 L98 46 L98 112 L62 112 L62 46 L50 62 L36 50 Z" fill={`url(#g-${motif})`} stroke={c3} strokeWidth="2" />
          <rect x="67" y="76" width="26" height="18" rx="6" fill={c1} opacity="0.55" />
        </g>
      )}
    </svg>
  );
}

export function LandingShowcase() {
  const { avatar, buddy, music, playTrack, togglePlayPause } = useApp();
  const [fashionFilter, setFashionFilter] = useState<"all" | "indian" | "western">("all");
  const [voiceMode, setVoiceMode] = useState<"listening" | "thinking" | "speaking">("speaking");
  const [langIdx, setLangIdx] = useState(1);

  const visibleFashion = useMemo(
    () => FASHION_SHOWCASE.filter((item) => fashionFilter === "all" || item.category === fashionFilter),
    [fashionFilter]
  );

  const synthTracks = useMemo(() => LOCAL_MUSIC_TRACKS.filter((t) => t.playable_in_app).slice(0, 3), []);

  return (
    <div className="space-y-24 sm:space-y-28 pb-16">
      {/* 1. SEPARATE VISUAL PREVIEWS: MY AVATAR & MY BUDDY */}
      <section id="characters" className="scroll-mt-28 mx-auto max-w-7xl px-4 sm:px-6 space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <Badge icon={Sparkles} text="Two Stylized 3D Characters" />
          <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight">
            Style <span className="text-gradient">My Avatar</span> &amp; <span className="text-gradient">My Buddy</span>.
          </h2>
          <p className="text-sm sm:text-base text-muted">
            Two adorable, expressive 3D characters — rotate them 360°, customize glossy eyes,
            sculpted hairstyles, streetwear, Indian couture, poses and expressions live.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* My Avatar Card */}
          <div className="glass-panel glass-panel-hover rounded-[2rem] p-5 space-y-4">
            <LazyAvatarStage character={avatar} cameraView="full" heightClass="h-[360px] sm:h-[420px]" showControls label="Scroll to preview My Avatar in 3D" />
            <div className="flex items-center justify-between gap-3 px-1">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-pink-300 flex items-center gap-1.5">
                  <User className="h-3.5 w-3.5" /> My Avatar
                </p>
                <h3 className="font-display text-2xl font-bold">{avatar.name}</h3>
                <p className="text-xs text-muted">Your personal look, glossy eyes, hair &amp; saved outfits.</p>
              </div>
              <Link href="/studio/avatar" className="btn-primary shrink-0 rounded-full px-5 py-2.5 text-xs font-bold">
                Customize →
              </Link>
            </div>
          </div>

          {/* My Buddy Card */}
          <div className="glass-panel glass-panel-hover rounded-[2rem] p-5 space-y-4">
            <LazyAvatarStage character={buddy} cameraView="full" heightClass="h-[360px] sm:h-[420px]" showControls label="Scroll to preview My Buddy in 3D" />
            <div className="flex items-center justify-between gap-3 px-1">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-sky-300 flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5" /> My Buddy (AI)
                </p>
                <h3 className="font-display text-2xl font-bold">{buddy.name}</h3>
                <p className="text-xs text-muted">Your caring, playful AI best friend — rename anytime.</p>
              </div>
              <Link href="/studio/buddy" className="btn-ghost shrink-0 rounded-full px-5 py-2.5 text-xs font-bold">
                Customize →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 2. FASHION STUDIO (INDIAN & WESTERN ILLUSTRATED PREVIEWS) */}
      <section id="fashion" className="scroll-mt-28 mx-auto max-w-7xl px-4 sm:px-6 space-y-7">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2.5 max-w-xl">
            <Badge icon={Scissors} text="Fashion Studio" />
            <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight">
              Indian heritage meets <span className="text-gradient">modern style</span>.
            </h2>
            <p className="text-sm text-muted">
              Explore sarees, lehengas, kurtis, blazers, gowns, and streetwear — recolor, choose fabrics,
              and save your favourite outfits.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {(["all", "indian", "western"] as const).map((cat) => (
              <button
                key={cat}
                onClick={() => setFashionFilter(cat)}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold capitalize transition ${
                  fashionFilter === cat
                    ? "bg-gradient-to-r from-violet-600 to-teal-500 text-white"
                    : "glass-panel text-muted hover:text-foreground"
                }`}
              >
                {cat === "all" ? "All Styles" : cat === "indian" ? "Indian Fashion" : "Western Fashion"}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visibleFashion.map((item) => (
            <Link
              key={item.name}
              href="/studio/wardrobe"
              className="group glass-panel glass-panel-hover rounded-3xl overflow-hidden flex flex-col"
            >
              <div
                className="h-44 flex items-center justify-center relative"
                style={{ background: `radial-gradient(circle at 50% 45%, ${item.palette[0]}55, #141126 78%)` }}
              >
                <div className="transition-transform duration-300 group-hover:scale-105">
                  <GarmentSilhouette motif={item.motif} palette={item.palette} />
                </div>
                <div className="absolute bottom-3 left-3 flex gap-1.5">
                  {item.palette.map((hex) => (
                    <span key={hex} className="h-4 w-4 rounded-full border border-white/30 shadow-sm" style={{ backgroundColor: hex }} />
                  ))}
                </div>
                <span className="absolute top-3 right-3 rounded-full bg-black/45 px-2.5 py-0.5 text-[10px] font-semibold text-white/90 capitalize backdrop-blur-sm">
                  {item.category}
                </span>
              </div>
              <div className="p-4 flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-base font-bold">{item.name}</h3>
                  <p className="text-[11px] text-muted">{item.style}</p>
                </div>
                <ArrowUpRight className="h-4 w-4 text-muted group-hover:text-teal-300 transition" />
              </div>
            </Link>
          ))}
        </div>

        <div className="flex flex-wrap gap-3">
          <Link href="/studio/wardrobe" className="btn-primary rounded-full px-6 py-2.5 text-xs font-bold">
            Open Fashion Wardrobe
          </Link>
          <Link href="/studio/designer" className="btn-ghost rounded-full px-6 py-2.5 text-xs font-semibold">
            Try Custom Outfit Designer
          </Link>
        </div>
      </section>

      {/* 3. VOICE-ONLY COMPANION & MULTILINGUAL DEMO */}
      <section id="voice" className="scroll-mt-28 mx-auto max-w-7xl px-4 sm:px-6">
        <div className="glass-panel rounded-[2.5rem] p-7 sm:p-12 grid gap-10 lg:grid-cols-12 items-center">
          <div className="lg:col-span-6 space-y-5">
            <Badge icon={Mic} text="Voice-First • Multilingual" />
            <h2 className="font-display text-3xl sm:text-5xl font-bold leading-tight">
              Talk naturally, in <span className="text-gradient">your language</span>.
            </h2>
            <p className="text-sm sm:text-base text-muted leading-relaxed">
              No text chat boxes. Just press talk and chat like a best friend in English, Telugu,
              Hindi, Tamil, Kannada, Malayalam, Korean, or Spanish — even mixed together.
            </p>
            <div className="flex flex-wrap gap-1.5">
              {LANG_SAMPLES.map((l, i) => (
                <button
                  key={l.name}
                  onClick={() => setLangIdx(i)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    langIdx === i ? "bg-gradient-to-r from-violet-600 to-teal-500 text-white" : "btn-ghost text-muted hover:text-foreground"
                  }`}
                >
                  {l.name}
                </button>
              ))}
            </div>
            <div className="rounded-2xl bg-black/35 border border-violet-300/15 px-5 py-4">
              <p className="text-[10px] font-bold uppercase tracking-widest text-teal-300 mb-1 flex items-center gap-1">
                <Globe2 className="h-3 w-3" /> Example spoken greeting
              </p>
              <p className="font-display text-lg font-bold">&ldquo;{LANG_SAMPLES[langIdx].sample}&rdquo;</p>
            </div>
            <Link href="/voice" className="btn-primary inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-bold">
              <Mic className="h-4 w-4" /> Talk to {buddy.name}
            </Link>
          </div>

          <div className="lg:col-span-6 rounded-3xl bg-black/35 border border-violet-300/15 p-8 flex flex-col items-center gap-6">
            <div className="flex items-end justify-center gap-1.5 h-28 w-full">
              {Array.from({ length: 19 }).map((_, i) => {
                const h =
                  voiceMode === "speaking"
                    ? 0.35 + Math.abs(Math.sin(i * 0.7)) * 0.65
                    : voiceMode === "listening"
                    ? 0.25 + Math.abs(Math.cos(i * 0.8)) * 0.45
                    : 0.2;
                return (
                  <span
                    key={i}
                    className={`w-1.5 rounded-full voice-bar ${
                      voiceMode === "speaking"
                        ? "bg-gradient-to-t from-violet-500 to-teal-300"
                        : voiceMode === "listening"
                        ? "bg-gradient-to-t from-teal-400 to-violet-300"
                        : "bg-violet-400/75"
                    }`}
                    style={{ height: `${Math.round(h * 96)}px`, animationDelay: `${i * 0.06}s` }}
                  />
                );
              })}
            </div>
            <div className="flex gap-2">
              {(["listening", "thinking", "speaking"] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => setVoiceMode(m)}
                  className={`rounded-full px-4 py-1.5 text-xs font-semibold capitalize transition ${
                    voiceMode === m ? "bg-violet-600 text-white" : "bg-white/10 text-muted hover:text-white"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
            <p className="text-[11px] text-muted text-center">
              Includes mute, interrupt mid-sentence, reconnect, and zero raw voice recording storage.
            </p>
          </div>
        </div>
      </section>

      {/* 4. GAMES LOUNGE PREVIEW */}
      <section id="games" className="scroll-mt-28 mx-auto max-w-7xl px-4 sm:px-6 space-y-7">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2.5 max-w-xl">
            <Badge icon={Gamepad2} text="Games Lounge • 15 Games" />
            <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight">
              Play solo, side-by-side, or <span className="text-gradient">with friends</span>.
            </h2>
            <p className="text-sm text-muted">
              Challenge {buddy.name}, pass the phone locally, or share a private 6-letter room code.
              Earn scores, unlock achievements, and track your match history.
            </p>
          </div>
          <Link href="/games" className="btn-primary rounded-full px-6 py-2.5 text-xs font-bold self-start">
            See All 15 Games →
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
          {FEATURED_GAMES.map((g) => (
            <Link
              key={g.id}
              href={`/games/${g.id}`}
              className="group glass-panel glass-panel-hover rounded-3xl overflow-hidden"
            >
              <div className={`h-24 bg-gradient-to-br ${g.grad} flex items-center justify-center text-4xl transition-transform group-hover:scale-105`}>
                {g.emoji}
              </div>
              <div className="p-3.5 flex items-center justify-between">
                <span className="text-xs font-bold">{g.name}</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-muted group-hover:text-teal-300" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 5. MUSIC LOUNGE PREVIEW (REAL PLAYABLE AUDIO!) */}
      <section id="music" className="scroll-mt-28 mx-auto max-w-7xl px-4 sm:px-6 space-y-7">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2.5 max-w-xl">
            <Badge icon={Music2} text="Music Lounge • 14 Moods" />
            <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight">
              Soundtracks that fit <span className="text-gradient">how you feel</span>.
            </h2>
            <p className="text-sm text-muted">
              Press play to hear soothing ambient music right inside your browser, or browse hand-picked
              mood recommendations for Spotify and YouTube Music.
            </p>
          </div>
          <Link href="/music" className="btn-primary rounded-full px-6 py-2.5 text-xs font-bold self-start">
            Open Music Lounge →
          </Link>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {MOODS.slice(0, 9).map((m) => (
            <Link
              key={m.id}
              href={`/music?mood=${m.id}`}
              className="glass-panel rounded-full px-3.5 py-1.5 text-xs font-medium hover:border-teal-400/40 transition"
            >
              {m.emoji} {m.label}
            </Link>
          ))}
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {synthTracks.map((t) => {
            const active = music.currentTrack?.id === t.id && music.isPlaying;
            return (
              <div key={t.id} className="glass-panel glass-panel-hover rounded-3xl p-4 space-y-3">
                <div
                  className="h-28 rounded-2xl p-3.5 flex items-center justify-between text-white"
                  style={{ background: `linear-gradient(135deg, ${t.gradient[0]}, ${t.gradient[1]})` }}
                >
                  <span className="rounded-full bg-teal-500/85 px-2.5 py-0.5 text-[10px] font-bold uppercase">
                    Playable Now
                  </span>
                  <button
                    onClick={() => (active ? togglePlayPause() : playTrack(t))}
                    aria-label={active ? `Pause ${t.title}` : `Play ${t.title}`}
                    className="flex h-12 w-12 items-center justify-center rounded-full bg-black/45 backdrop-blur-md hover:scale-105 transition"
                  >
                    {active ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5 ml-0.5" />}
                  </button>
                </div>
                <div>
                  <h3 className="font-display text-base font-bold">{t.title}</h3>
                  <p className="text-xs text-muted capitalize">{t.mood} • {t.genre}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function Badge({
  icon: Icon,
  text,
}: {
  icon: React.ComponentType<{ className?: string }>;
  text: string;
}) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-violet-300/20 bg-violet-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-violet-200">
      <Icon className="h-3.5 w-3.5 text-teal-300" />
      {text}
    </span>
  );
}
