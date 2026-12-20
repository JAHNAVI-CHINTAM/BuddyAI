"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Mic, Sparkles, Volume2 } from "lucide-react";
import { HumanAvatarViewer } from "@/components/avatar3d/HumanAvatarViewer";
import { useApp } from "@/lib/app-context";
import type { ExpressionType } from "@/lib/types";

const PARTICLES = [
  { left: "7%", top: "18%", size: 4, delay: "0s", color: "bg-violet-400/55" },
  { left: "19%", top: "74%", size: 3, delay: "1.4s", color: "bg-teal-300/60" },
  { left: "38%", top: "10%", size: 5, delay: "2.2s", color: "bg-purple-300/45" },
  { left: "54%", top: "82%", size: 4, delay: "0.7s", color: "bg-teal-400/50" },
  { left: "75%", top: "20%", size: 3, delay: "2.9s", color: "bg-violet-300/55" },
  { left: "92%", top: "64%", size: 5, delay: "1.8s", color: "bg-purple-400/45" },
];

const HERO_EXPRESSIONS: { id: ExpressionType; label: string }[] = [
  { id: "happy", label: "Happy" },
  { id: "shy", label: "Shy" },
  { id: "laughing", label: "Laughing" },
  { id: "excited", label: "Excited" },
];

export function LandingHero() {
  const { avatar, buddy, updateBuddy } = useApp();
  const [pulseTalk, setPulseTalk] = useState(false);

  return (
    <section className="relative overflow-hidden pt-6 pb-16 sm:pt-10 sm:pb-24">
      {/* Dreamy Pastel Pink, Purple & Sky-Blue Atmosphere */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {PARTICLES.map((p, idx) => (
          <span
            key={idx}
            className={`absolute rounded-full ${p.color} animate-particle blur-[0.5px]`}
            style={{ left: p.left, top: p.top, width: p.size, height: p.size, animationDelay: p.delay }}
          />
        ))}
        <div className="absolute -top-36 left-1/5 h-[480px] w-[480px] rounded-full bg-pink-500/20 blur-[135px]" />
        <div className="absolute top-16 right-0 h-[440px] w-[440px] rounded-full bg-sky-400/18 blur-[125px]" />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 grid gap-10 lg:grid-cols-12 items-center">
        {/* Balanced Typography Column */}
        <div className="lg:col-span-5 space-y-6 text-center lg:text-left">
          <div className="inline-flex items-center gap-2 rounded-full border border-pink-300/30 bg-pink-500/10 px-4 py-1.5 text-xs font-semibold text-pink-200 backdrop-blur-md">
            <Sparkles className="h-3.5 w-3.5 text-sky-300" />
            Not a chatbot. A living companion universe.
          </div>

          <h1 className="font-display text-5xl sm:text-6xl xl:text-[70px] font-bold leading-[1.03] tracking-tight">
            Your world with{" "}
            <span className="text-gradient">{buddy.name || "Nova"}.</span>
          </h1>

          <p className="text-base sm:text-lg text-muted leading-relaxed max-w-lg mx-auto lg:mx-0">
            Create your adorable 3D avatar, style your AI best friend, talk naturally, explore
            streetwear &amp; Indian couture, play games and discover music.
          </p>

          {/* Prominent Primary & Secondary CTAs */}
          <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 pt-1">
            <Link
              href="/onboarding"
              className="btn-primary inline-flex items-center gap-2 rounded-full px-8 py-4 text-sm sm:text-base font-bold"
            >
              Enter Universe <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/voice"
              className="btn-ghost inline-flex items-center gap-2 rounded-full px-7 py-4 text-sm sm:text-base font-semibold"
            >
              <Mic className="h-4 w-4 text-sky-300" /> Talk to {buddy.name || "Nova"}
            </Link>
          </div>

          <div className="flex flex-wrap items-center justify-center lg:justify-start gap-x-5 gap-y-2 text-xs text-muted">
            <Link href="/auth" className="font-semibold text-pink-300 hover:text-sky-300 transition underline underline-offset-4">
              Sign In
            </Link>
            <span>•</span>
            <Link href="/home" className="hover:text-foreground transition">
              Open Dashboard →
            </Link>
          </div>

          {/* Simple Interactive Expression & Voice Preview Controls */}
          <div className="pt-2 space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-muted">
              Try {buddy.name || "Nova"}&apos;s live expressions
            </p>
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-1.5">
              {HERO_EXPRESSIONS.map((ex) => (
                <button
                  key={ex.id}
                  onClick={() => updateBuddy({ expression: ex.id })}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    buddy.expression === ex.id
                      ? "bg-gradient-to-r from-pink-500 via-purple-500 to-sky-500 text-white shadow-md"
                      : "btn-ghost text-muted hover:text-foreground"
                  }`}
                >
                  {ex.label}
                </button>
              ))}
              <button
                onClick={() => setPulseTalk((p) => !p)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  pulseTalk
                    ? "border border-sky-400/50 bg-sky-500/20 text-sky-200"
                    : "btn-ghost text-muted hover:text-foreground"
                }`}
              >
                <Volume2 className="h-3.5 w-3.5" />
                {pulseTalk ? "Stop Speaking" : "Preview Voice Motion"}
              </button>
            </div>
          </div>
        </div>

        {/* Iconic Duo Stylized 3D Stage (matching reference side-by-side vibe!) */}
        <div className="lg:col-span-7 relative">
          <div className="pointer-events-none absolute -inset-4 rounded-[2.5rem] bg-gradient-to-tr from-pink-400/30 via-purple-400/20 to-sky-300/30 blur-2xl" />
          <div className="relative">
            <HumanAvatarViewer
              character={avatar}
              buddyCharacter={buddy}
              cameraView="full"
              isSpeaking={pulseTalk}
              heightClass="h-[460px] sm:h-[560px] lg:h-[620px]"
              showControls
            />

            {/* Floating Voice Waveform Indicator */}
            <div className="pointer-events-none absolute top-4 left-4 flex items-center gap-3 rounded-full bg-white/78 border border-violet-200/80 px-4 py-2 backdrop-blur-xl shadow-sm">
              <div className="flex items-end gap-[3px] h-4" aria-hidden="true">
                {[0.4, 0.9, 0.55, 1, 0.72, 0.48, 0.85].map((h, i) => (
                  <span
                    key={i}
                    className={`w-[3px] rounded-full bg-gradient-to-t from-pink-500 via-purple-500 to-sky-400 ${
                      pulseTalk ? "voice-bar" : "opacity-75"
                    }`}
                    style={{
                      height: `${Math.round((pulseTalk ? h : h * 0.55) * 14)}px`,
                      animationDelay: `${i * 0.08}s`,
                    }}
                  />
                ))}
              </div>
              <span className="text-[11px] font-bold text-violet-950">
                {avatar.name} &amp; {buddy.name || "Nova"} • {pulseTalk ? "Speaking live" : "Waving & blinking"}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
