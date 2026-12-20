"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Brain,
  Check,
  Gamepad2,
  Globe2,
  Mic,
  Music2,
  Palette,
  Pause,
  Play,
  Scissors,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { HumanAvatarViewer } from "@/components/avatar3d/HumanAvatarViewer";
import { useApp } from "@/lib/app-context";
import { LOCAL_CLOTHING_CATALOG } from "@/lib/fashion-catalog";
import { LOCAL_MUSIC_TRACKS, MOODS } from "@/lib/music-catalog";

const ALL_15_GAMES = [
  { id: "connect-four", name: "Connect Four", tag: "Board", emoji: "🔴" },
  { id: "tic-tac-toe", name: "Tic-Tac-Toe", tag: "Board", emoji: "❌" },
  { id: "chess", name: "Chess", tag: "Board", emoji: "♟️" },
  { id: "ludo", name: "Ludo Star Race", tag: "Board", emoji: "🎲" },
  { id: "battleship", name: "Battleship Radar", tag: "Board", emoji: "🚢" },
  { id: "colorcard", name: "ColorCard", tag: "Card", emoji: "🃏" },
  { id: "memory-match", name: "Memory Match", tag: "Party", emoji: "🧠" },
  { id: "trivia", name: "Trivia Battles", tag: "Quiz", emoji: "🏆" },
  { id: "would-you-rather", name: "Would You Rather", tag: "Party", emoji: "🤔" },
  { id: "truth-or-dare", name: "Truth or Dare", tag: "Party", emoji: "🔥" },
  { id: "word-chain", name: "Word Chain", tag: "Word", emoji: "🔤" },
  { id: "word-scramble", name: "Word Scramble", tag: "Word", emoji: "🔀" },
  { id: "riddles", name: "Riddles", tag: "Puzzle", emoji: "💡" },
  { id: "rock-paper-scissors", name: "Rock Paper Scissors", tag: "Casual", emoji: "✂️" },
  { id: "reaction", name: "Reaction Challenge", tag: "Casual", emoji: "⚡" },
];

const LANG_SAMPLES = [
  { code: "en", name: "English", sample: "Hey! Ready to unwind, pick an outfit, or play a quick round?", tag: "Natural voice" },
  { code: "te", name: "Telugu + English", sample: "Ela unnav mama? Ee roju peaceful Telugu songs vinadama?", tag: "Code-switching" },
  { code: "hi", name: "Hindi + English", sample: "Arre yaar, aaj kya vibe hai — game khelein ya music sunein?", tag: "Code-switching" },
  { code: "ta", name: "Tamil + English", sample: "Machan epdi iruka? Chill vibes venuma illa trivia battle ah?", tag: "Code-switching" },
  { code: "kn", name: "Kannada", sample: "Hegiddiya macha? Ivatthu enu special plan ide?", tag: "Natural voice" },
  { code: "ml", name: "Malayalam", sample: "Sukhamano machane? Nalla soothing playlist idatte?", tag: "Natural voice" },
  { code: "ko", name: "Korean", sample: "Annyeong! 오늘 기분 어때요? Feel like K-inspired fashion?", tag: "Mixed supported" },
  { code: "es", name: "Spanish", sample: "¡Hola! Qué buena vibra hoy — ¿música o una partida?", tag: "Natural voice" },
];

const QUICK_HAIR = [
  { label: "Ash → Teal", root: "#ccc8bc", tip: "#4a9e9b" },
  { label: "Lavender", root: "#b8a8e8", tip: "#6d28d9" },
  { label: "Espresso", root: "#2f1e14", tip: "#6f4e37" },
  { label: "Rose Gold", root: "#e7b9a8", tip: "#db2777" },
];

export function LandingShowcase() {
  const { avatar, buddy, updateAvatar, music, playTrack, togglePlayPause } = useApp();
  const [voiceMode, setVoiceMode] = useState<"listening" | "thinking" | "speaking">("speaking");
  const [fashionCat, setFashionCat] = useState<string>("indian");
  const [langIdx, setLangIdx] = useState(1);
  const [demoConsent, setDemoConsent] = useState(true);

  const fashionItems = useMemo(
    () =>
      LOCAL_CLOTHING_CATALOG.filter((i) => fashionCat === "all" || i.category === fashionCat).slice(0, 6),
    [fashionCat]
  );

  const synthTracks = useMemo(() => LOCAL_MUSIC_TRACKS.filter((t) => t.playable_in_app), []);
  const externalTracks = useMemo(() => LOCAL_MUSIC_TRACKS.filter((t) => !t.playable_in_app).slice(0, 3), []);

  return (
    <div className="space-y-24 sm:space-y-32 pb-20">
      {/* 1. VOICE-ONLY AI COMPANION */}
      <section id="voice" className="scroll-mt-28 mx-auto max-w-7xl px-4 sm:px-6">
        <div className="glass-panel rounded-[2.5rem] p-7 sm:p-12 grid gap-10 lg:grid-cols-12 items-center relative overflow-hidden">
          <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-violet-600/20 blur-3xl" />
          <div className="lg:col-span-6 space-y-5 relative">
            <Eyebrow icon={Mic} text="01 • Voice-Only AI Companion" />
            <h2 className="font-display text-3xl sm:text-5xl font-bold leading-tight tracking-tight">
              No chat bubbles. Just real <span className="text-gradient">voice conversations</span>.
            </h2>
            <p className="text-sm sm:text-base text-muted leading-relaxed">
              Talk naturally with {buddy.name} using low-latency WebRTC voice (OpenAI Realtime when configured server-side,
              with built-in browser Web Speech fallback). Mute, interrupt mid-sentence, reconnect, and switch voices anytime.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              {(["listening", "thinking", "speaking"] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => setVoiceMode(m)}
                  className={`rounded-full px-4 py-2 text-xs font-semibold capitalize transition ${
                    voiceMode === m
                      ? "bg-gradient-to-r from-violet-600 to-teal-500 text-white"
                      : "btn-ghost text-muted hover:text-foreground"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
            <Link href="/voice" className="btn-primary inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold">
              Launch Voice Companion <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="lg:col-span-6 flex flex-col items-center gap-5 relative">
            <div className="w-full max-w-md rounded-3xl bg-black/35 border border-violet-300/15 p-8 flex flex-col items-center gap-5">
              <div className="flex items-end justify-center gap-1.5 h-24 w-full">
                {Array.from({ length: 21 }).map((_, i) => {
                  const base =
                    voiceMode === "speaking"
                      ? 0.35 + Math.abs(Math.sin(i * 0.65)) * 0.65
                      : voiceMode === "listening"
                      ? 0.28 + Math.abs(Math.cos(i * 0.8)) * 0.45
                      : 0.22;
                  return (
                    <span
                      key={i}
                      className={`w-1.5 rounded-full voice-bar ${
                        voiceMode === "speaking"
                          ? "bg-gradient-to-t from-violet-500 to-teal-300"
                          : voiceMode === "listening"
                          ? "bg-gradient-to-t from-teal-400 to-violet-300"
                          : "bg-violet-400/70"
                      }`}
                      style={{ height: `${Math.round(base * 88)}px`, animationDelay: `${i * 0.06}s` }}
                    />
                  );
                })}
              </div>
              <div className="flex flex-wrap justify-center gap-2 text-[11px] font-semibold">
                <span className="rounded-full bg-teal-500/15 border border-teal-400/30 px-3 py-1 text-teal-300 capitalize">
                  State: {voiceMode}
                </span>
                <span className="rounded-full bg-violet-500/15 border border-violet-400/30 px-3 py-1 text-violet-300">
                  Barge-in interrupt supported
                </span>
                <span className="rounded-full bg-white/5 border border-white/10 px-3 py-1 text-muted">
                  Zero raw audio saved
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. REALISTIC MY AVATAR & MY BUDDY */}
      <section id="characters" className="scroll-mt-28 mx-auto max-w-7xl px-4 sm:px-6 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-3 max-w-2xl">
            <Eyebrow icon={Users} text="02 • Dual Realistic 3D Humans" />
            <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight">
              Meet <span className="text-gradient">My Avatar</span> &amp; <span className="text-gradient">My Buddy</span>.
            </h2>
            <p className="text-sm sm:text-base text-muted">
              Two independent rigged 3D human characters with ARKit facial blendshapes, blinking, breathing,
              real-time voice lip-sync, and studio IBL lighting — never cartoons or flat cutouts.
            </p>
          </div>
          <div className="flex gap-2">
            <Link href="/studio/avatar" className="btn-ghost rounded-full px-5 py-2.5 text-xs font-semibold">
              Edit My Avatar
            </Link>
            <Link href="/studio/buddy" className="btn-primary rounded-full px-5 py-2.5 text-xs font-semibold">
              Edit My Buddy
            </Link>
          </div>
        </div>

        <HumanAvatarViewer
          character={avatar}
          buddyCharacter={buddy}
          cameraView="full"
          heightClass="h-[460px] sm:h-[540px]"
          showControls
        />
      </section>

      {/* 3. AVATAR CUSTOMIZATION STUDIO */}
      <section id="studio" className="scroll-mt-28 mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid gap-8 lg:grid-cols-12 items-center">
          <div className="lg:col-span-5 space-y-5">
            <Eyebrow icon={Palette} text="03 • Avatar Customization Studio" />
            <h2 className="font-display text-3xl sm:text-4xl font-bold leading-tight">
              Every detail live on your real <span className="text-gradient">3D character</span>.
            </h2>
            <p className="text-sm text-muted leading-relaxed">
              Tune skin glow, rosy warmth, dark brown to violet eye colors, ash-silver to teal ombre hair shaders,
              ARKit facial shaping, body proportions, eyewear, headphones, and save multiple appearances.
            </p>

            <div className="glass-panel rounded-3xl p-5 space-y-4">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-muted">
                Test Live Hair Ombre on Hero Avatar
              </p>
              <div className="grid grid-cols-2 gap-2">
                {QUICK_HAIR.map((h) => {
                  const active = avatar.studio_tweaks?.hairTint === h.root && avatar.studio_tweaks?.hairTipTint === h.tip;
                  return (
                    <button
                      key={h.label}
                      onClick={() =>
                        updateAvatar({
                          studio_tweaks: { hairTint: h.root, hairTipTint: h.tip, hairOmbreStrength: 0.92 },
                        })
                      }
                      className={`flex items-center gap-2.5 rounded-2xl border px-3 py-2.5 text-xs font-semibold transition ${
                        active ? "border-teal-400 bg-teal-500/15 text-teal-200" : "border-white/10 bg-white/[0.04] hover:border-white/25"
                      }`}
                    >
                      <span className="h-5 w-5 rounded-full border border-white/25 shrink-0" style={{ background: `linear-gradient(135deg, ${h.root}, ${h.tip})` }} />
                      {h.label}
                    </button>
                  );
                })}
              </div>
              <Link href="/studio/avatar" className="btn-primary w-full inline-flex items-center justify-center gap-2 rounded-full py-2.5 text-xs font-bold">
                Open Full Avatar Studio <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7 grid sm:grid-cols-2 gap-4">
            {[
              { title: "Skin & Korean Glow", desc: "Fair porcelain through deep rich tones, satin roughness glow, subtle rosy cheek warmth, lash darkness & teeth brightness." },
              { title: "ARKit Face Shaping", desc: "Face width, gentle smile, cheek fullness, jaw projection, brow lift & arch, lip pout, and nose scrunch." },
              { title: "3D Ombre Hair Shader", desc: "Local-space GLSL root-to-tip gradients preserving individual hair strand alpha, normal maps, and silky shine from every angle." },
              { title: "Save Multiple Looks", desc: "Switch between Avaturn, AvatarSDK, Brunette, or upload your own CC4 / Blender / Avaturn .glb rig anytime." },
            ].map((card) => (
              <div key={card.title} className="glass-panel glass-panel-hover rounded-3xl p-6 space-y-2.5">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-violet-500/20 text-teal-300">
                  <Sparkles className="h-4 w-4" />
                </span>
                <h3 className="font-display text-lg font-bold">{card.title}</h3>
                <p className="text-xs text-muted leading-relaxed">{card.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. FASHION WARDROBE & CUSTOM OUTFIT DESIGNER */}
      <section id="fashion" className="scroll-mt-28 mx-auto max-w-7xl px-4 sm:px-6 space-y-7">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-3 max-w-2xl">
            <Eyebrow icon={Scissors} text="04 • Fashion Wardrobe & Custom Designer" />
            <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight">
              From Kanchipuram sarees to <span className="text-gradient">Seoul streetwear</span>.
            </h2>
            <p className="text-sm text-muted">
              Real catalog preview from our seeded wardrobe — 25 fashion aesthetics, Indian &amp; western clothing,
              custom colors, 9 patterns, 11 fabrics, embroidery trims, and saved outfits.
            </p>
          </div>
          <div className="flex gap-2">
            <Link href="/studio/wardrobe" className="btn-ghost rounded-full px-5 py-2.5 text-xs font-semibold">
              Browse Wardrobe
            </Link>
            <Link href="/studio/designer" className="btn-primary rounded-full px-5 py-2.5 text-xs font-semibold">
              Outfit Designer
            </Link>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            ["indian", "Indian Fashion"],
            ["tops", "Tops"],
            ["dresses", "Dresses & Gowns"],
            ["outerwear", "Outerwear"],
            ["footwear", "Footwear"],
          ].map(([slug, label]) => (
            <button
              key={slug}
              onClick={() => setFashionCat(slug)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                fashionCat === slug
                  ? "bg-gradient-to-r from-violet-600 to-teal-500 text-white"
                  : "glass-panel text-muted hover:text-foreground"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {fashionItems.map((item) => (
            <Link
              key={item.slug}
              href="/studio/wardrobe"
              className="glass-panel glass-panel-hover rounded-3xl p-4 space-y-3"
            >
              <div
                className="h-28 rounded-2xl p-3 flex items-end justify-between"
                style={{
                  background: `linear-gradient(135deg, ${item.default_color}, ${item.secondary_color || item.default_color})`,
                }}
              >
                <span className="rounded-full bg-black/50 px-2.5 py-0.5 text-[10px] font-semibold text-white capitalize backdrop-blur-sm">
                  {item.fabric} • {item.pattern}
                </span>
              </div>
              <div>
                <h3 className="font-display text-base font-bold">{item.name}</h3>
                <p className="text-[11px] text-muted capitalize">{item.aesthetic} • {item.sub_type}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 5. 15 PLAYABLE GAMES */}
      <section id="games" className="scroll-mt-28 mx-auto max-w-7xl px-4 sm:px-6 space-y-7">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-3 max-w-2xl">
            <Eyebrow icon={Gamepad2} text="05 • 15 Playable Games" />
            <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight">
              Play vs <span className="text-gradient">{buddy.name}</span>, locally, or online.
            </h2>
            <p className="text-sm text-muted">
              Click any game below to launch the real playable board — with private 6-letter room codes,
              scores, rank tiers, achievements, and match history.
            </p>
          </div>
          <Link href="/games" className="btn-primary rounded-full px-6 py-2.5 text-xs font-bold self-start">
            Open Games Lounge →
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {ALL_15_GAMES.map((g) => (
            <Link
              key={g.id}
              href={`/games/${g.id}`}
              className="glass-panel glass-panel-hover rounded-2xl p-4 flex flex-col justify-between gap-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-2xl">{g.emoji}</span>
                <span className="rounded-full bg-white/[0.06] px-2 py-0.5 text-[10px] text-muted">{g.tag}</span>
              </div>
              <span className="text-xs font-bold leading-snug">{g.name}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* 6. MOOD-BASED MUSIC LOUNGE (REAL PLAYABLE WEB AUDIO!) */}
      <section id="music" className="scroll-mt-28 mx-auto max-w-7xl px-4 sm:px-6 space-y-7">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-3 max-w-2xl">
            <Eyebrow icon={Music2} text="06 • Mood-Based Music Lounge" />
            <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight">
              Press play on your <span className="text-gradient">exact mood</span>.
            </h2>
            <p className="text-sm text-muted">
              Try a live royalty-free Web Audio ambient soundscape right here, or discover Telugu, Hindi, Tamil,
              Korean &amp; global tracks via authorized Spotify and YouTube Music links.
            </p>
          </div>
          <Link href="/music" className="btn-primary rounded-full px-6 py-2.5 text-xs font-bold self-start">
            Open Music Lounge →
          </Link>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {MOODS.slice(0, 10).map((m) => (
            <Link
              key={m.id}
              href={`/music?mood=${m.id}`}
              className="glass-panel rounded-full px-3.5 py-1.5 text-xs font-medium hover:border-teal-400/40 transition"
            >
              {m.emoji} {m.label}
            </Link>
          ))}
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {synthTracks.slice(0, 3).map((t) => {
            const active = music.currentTrack?.id === t.id && music.isPlaying;
            return (
              <div key={t.id} className="glass-panel glass-panel-hover rounded-3xl p-4 space-y-3">
                <div
                  className="h-24 rounded-2xl p-3 flex items-center justify-between text-white"
                  style={{ background: `linear-gradient(135deg, ${t.gradient[0]}, ${t.gradient[1]})` }}
                >
                  <span className="rounded-full bg-teal-500/85 px-2.5 py-0.5 text-[10px] font-bold uppercase">
                    Live In-App Synth
                  </span>
                  <button
                    onClick={() => (active ? togglePlayPause() : playTrack(t))}
                    aria-label={active ? `Pause ${t.title}` : `Play ${t.title}`}
                    className="flex h-11 w-11 items-center justify-center rounded-full bg-black/45 backdrop-blur-md hover:scale-105 transition"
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

        <div className="flex flex-wrap items-center gap-3 text-xs text-muted">
          <span className="font-semibold text-foreground/80">External discovery picks:</span>
          {externalTracks.map((t) => (
            <Link key={t.id} href="/music" className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 hover:border-violet-400/40 transition">
              {t.title} — {t.artist} ({t.language})
            </Link>
          ))}
        </div>
      </section>

      {/* 7. MULTILINGUAL CONVERSATIONS */}
      <section id="languages" className="scroll-mt-28 mx-auto max-w-7xl px-4 sm:px-6">
        <div className="glass-panel rounded-[2.5rem] p-7 sm:p-12 space-y-6">
          <div className="max-w-2xl space-y-3">
            <Eyebrow icon={Globe2} text="07 • Automatic Multilingual Conversations" />
            <h2 className="font-display text-3xl sm:text-4xl font-bold leading-tight">
              Speak the way you <span className="text-gradient">actually talk</span>.
            </h2>
            <p className="text-sm text-muted">
              Auto-detects languages and mixed speech like Telugu + English or Hindi + English — with manual override
              anytime and safe slang adaptation that filters offensive language.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {LANG_SAMPLES.map((l, idx) => (
              <button
                key={l.code}
                onClick={() => setLangIdx(idx)}
                className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                  langIdx === idx
                    ? "bg-gradient-to-r from-violet-600 to-teal-500 text-white"
                    : "btn-ghost text-muted hover:text-foreground"
                }`}
              >
                {l.name}
              </button>
            ))}
          </div>

          <div className="rounded-3xl bg-black/35 border border-violet-300/15 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-widest text-teal-300">
                {LANG_SAMPLES[langIdx].tag} • Example spoken reply
              </span>
              <p className="font-display text-xl sm:text-2xl font-bold">
                &ldquo;{LANG_SAMPLES[langIdx].sample}&rdquo;
              </p>
            </div>
            <Link href="/voice" className="btn-ghost shrink-0 rounded-full px-5 py-2.5 text-xs font-semibold">
              Try in Voice →
            </Link>
          </div>
        </div>
      </section>

      {/* 8. CONSENT-BASED MEMORY & PRIVACY */}
      <section id="memory" className="scroll-mt-28 mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid gap-8 lg:grid-cols-12 items-center">
          <div className="lg:col-span-6 space-y-5">
            <Eyebrow icon={Brain} text="08 • Consent-Based Memory" />
            <h2 className="font-display text-3xl sm:text-4xl font-bold leading-tight">
              Your memories stay <span className="text-gradient">under your control</span>.
            </h2>
            <p className="text-sm text-muted leading-relaxed">
              Nothing personal is saved unless you opt in. Inspect, edit, pause, or delete every single approved memory,
              and delete your entire account in one click anytime.
            </p>
            <ul className="space-y-2.5 text-sm">
              {[
                "No raw voice recordings stored by default",
                "Always transparent that your buddy is AI",
                "API keys stay strictly server-side",
                "Full cascading account & data deletion",
              ].map((line) => (
                <li key={line} className="flex items-center gap-2.5">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-teal-500/20 text-teal-300">
                    <Check className="h-3.5 w-3.5" />
                  </span>
                  <span className="text-foreground/90">{line}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-6 glass-panel rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2 text-sm font-bold">
                <ShieldCheck className="h-4 w-4 text-teal-300" /> Interactive Consent Toggle
              </div>
              <button
                onClick={() => setDemoConsent((v) => !v)}
                role="switch"
                aria-checked={demoConsent}
                className={`rounded-full px-3.5 py-1 text-xs font-semibold transition ${
                  demoConsent ? "bg-teal-500/20 text-teal-300 border border-teal-400/40" : "bg-white/10 text-muted border border-white/10"
                }`}
              >
                {demoConsent ? "Consent ON" : "Consent OFF"}
              </button>
            </div>
            <div className="space-y-2 text-xs">
              {[
                { k: "Preferred name", v: "Your chosen nickname" },
                { k: "Language vibe", v: "English + Telugu mix" },
                { k: "Favorite genre", v: "Lo-fi & Indie acoustics" },
              ].map((m) => (
                <div
                  key={m.k}
                  className={`flex items-center justify-between rounded-2xl px-4 py-3 border transition ${
                    demoConsent ? "bg-white/[0.04] border-violet-300/15" : "bg-black/20 border-white/5 opacity-45"
                  }`}
                >
                  <div>
                    <span className="font-bold">{m.k}:</span> <span className="text-muted">{m.v}</span>
                  </div>
                  <span className="text-[10px] font-semibold text-teal-300">{demoConsent ? "Editable" : "Paused"}</span>
                </div>
              ))}
            </div>
            <Link href="/settings" className="btn-ghost w-full inline-flex items-center justify-center rounded-full py-2.5 text-xs font-semibold">
              Manage Real Memory Settings →
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

function Eyebrow({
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
