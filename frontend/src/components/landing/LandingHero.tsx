"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Mic, Sparkles } from "lucide-react";
import { HumanAvatarViewer } from "@/components/avatar3d/HumanAvatarViewer";
import { useApp } from "@/lib/app-context";
import type { ExpressionType } from "@/lib/types";

const PARTICLES = [
  { left: "8%", top: "18%", size: 4, delay: "0s", color: "bg-violet-400/50" },
  { left: "22%", top: "68%", size: 3, delay: "1.4s", color: "bg-teal-300/55" },
  { left: "41%", top: "12%", size: 5, delay: "2.1s", color: "bg-purple-300/40" },
  { left: "58%", top: "78%", size: 4, delay: "0.8s", color: "bg-teal-400/45" },
  { left: "77%", top: "24%", size: 3, delay: "3.0s", color: "bg-violet-300/50" },
  { left: "91%", top: "62%", size: 5, delay: "1.9s", color: "bg-purple-400/45" },
  { left: "14%", top: "45%", size: 3, delay: "2.6s", color: "bg-teal-300/40" },
  { left: "66%", top: "40%", size: 3, delay: "0.4s", color: "bg-violet-300/45" },
];

const HERO_EXPRESSIONS: { id: ExpressionType; label: string }[] = [
  { id: "smile", label: "Smile" },
  { id: "happy", label: "Happy" },
  { id: "playful", label: "Playful" },
  { id: "calm", label: "Calm" },
];

export function LandingHero() {
  const { avatar, updateAvatar, buddy } = useApp();
  const [pulseTalk, setPulseTalk] = useState(false);

  // Showcase the high-detail realistic Avaturn model (Nova / hero companion!)
  const novaHero = {
    ...avatar,
    name: buddy.name || "Nova",
    role: "buddy" as const,
  };

  return (
    <section className="relative overflow-hidden pt-8 pb-20 sm:pt-12 sm:pb-28">
      {/* Subtle Ambient Floating Particles */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {PARTICLES.map((p, idx) => (
          <span
            key={idx}
            className={`absolute rounded-full ${p.color} animate-particle blur-[0.5px]`}
            style={{ left: p.left, top: p.top, width: p.size, height: p.size, animationDelay: p.delay }}
          />
        ))}
        <div className="absolute -top-32 left-1/4 h-[460px] w-[460px] rounded-full bg-violet-600/20 blur-[130px]" />
        <div className="absolute top-12 right-0 h-[420px] w-[420px] rounded-full bg-teal-400/12 blur-[120px]" />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 grid gap-10 lg:grid-cols-12 items-center">
        {/* Copy Column */}
        <div className="lg:col-span-5 space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-violet-300/25 bg-violet-500/10 px-4 py-1.5 text-xs font-semibold text-violet-200 backdrop-blur-md">
            <Sparkles className="h-3.5 w-3.5 text-teal-300" />
            Not a chatbot. A living companion universe.
          </div>

          <h1 className="font-display text-5xl sm:text-6xl xl:text-[68px] font-bold leading-[1.02] tracking-tight">
            Your world with{" "}
            <span className="text-gradient">{novaHero.name}.</span>
          </h1>

          <p className="text-base sm:text-lg text-muted leading-relaxed max-w-lg">
            Create your own avatar, meet your AI companion, talk naturally, explore fashion,
            play games and discover music.
          </p>

          {/* Primary & Secondary CTAs */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              href="/onboarding"
              className="btn-primary inline-flex items-center gap-2 rounded-full px-8 py-4 text-sm font-bold"
            >
              Enter Universe <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/voice"
              className="btn-ghost inline-flex items-center gap-2 rounded-full px-6 py-4 text-sm font-semibold"
            >
              <Mic className="h-4 w-4 text-teal-300" /> Talk to {novaHero.name}
            </Link>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-xs text-muted">
            <Link href="/auth" className="font-semibold text-violet-300 hover:text-teal-300 transition underline underline-offset-4">
              Already have an account? Sign In
            </Link>
            <Link href="/home" className="hover:text-foreground transition">
              Go to Dashboard →
            </Link>
          </div>

          {/* Live Expression Micro-Controls */}
          <div className="pt-3 space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-muted">
              Try Live Expression
            </p>
            <div className="flex flex-wrap gap-1.5">
              {HERO_EXPRESSIONS.map((ex) => (
                <button
                  key={ex.id}
                  onClick={() => updateAvatar({ expression: ex.id })}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    avatar.expression === ex.id
                      ? "bg-gradient-to-r from-violet-600 to-teal-500 text-white shadow-md"
                      : "btn-ghost text-muted hover:text-foreground"
                  }`}
                >
                  {ex.label}
                </button>
              ))}
              <button
                onClick={() => setPulseTalk((p) => !p)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  pulseTalk
                    ? "border border-teal-400/50 bg-teal-500/20 text-teal-200"
                    : "btn-ghost text-muted hover:text-foreground"
                }`}
              >
                {pulseTalk ? "Stop Voice Pulse" : "Preview Lip-Sync"}
              </button>
            </div>
          </div>
        </div>

        {/* Large Interactive Realistic 3D Nova Stage */}
        <div className="lg:col-span-7 relative">
          <div className="pointer-events-none absolute -inset-4 rounded-[2.5rem] bg-gradient-to-tr from-violet-600/25 via-purple-500/10 to-teal-400/20 blur-2xl" />
          <div className="relative">
            <HumanAvatarViewer
              character={novaHero}
              cameraView="face"
              isSpeaking={pulseTalk}
              heightClass="h-[460px] sm:h-[560px] lg:h-[620px]"
              showControls
            />

            {/* Floating Live Voice Waveform Pill */}
            <div className="pointer-events-none absolute top-4 left-4 flex items-center gap-3 rounded-full bg-black/50 border border-violet-300/20 px-4 py-2 backdrop-blur-xl">
              <div className="flex items-end gap-[3px] h-4" aria-hidden="true">
                {[0.4, 0.9, 0.6, 1, 0.7, 0.5, 0.85].map((h, i) => (
                  <span
                    key={i}
                    className={`w-[3px] rounded-full bg-gradient-to-t from-violet-400 to-teal-300 ${
                      pulseTalk ? "voice-bar" : "opacity-70"
                    }`}
                    style={{
                      height: `${Math.round((pulseTalk ? h : h * 0.6) * 14)}px`,
                      animationDelay: `${i * 0.08}s`,
                    }}
                  />
                ))}
              </div>
              <span className="text-[11px] font-semibold text-white/90">
                {novaHero.name} • {pulseTalk ? "Speaking preview" : "Voice-ready AI"}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
