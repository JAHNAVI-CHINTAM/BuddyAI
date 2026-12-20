"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown, Lock, Mic, ShieldCheck, Sparkles, Trash2 } from "lucide-react";

const STEPS = [
  {
    num: "01",
    title: "Create your space & names",
    desc: "Sign up or jump straight into onboarding. Choose what to be called, name your AI companion, and pick your starting language and voice tone.",
  },
  {
    num: "02",
    title: "Style My Avatar & My Buddy",
    desc: "Customize realistic rigged 3D humans — skin glow, eye colors, ash-silver to teal ombre hair, ARKit expressions, eyewear, western & Indian fashion.",
  },
  {
    num: "03",
    title: "Talk, play & tune your mood",
    desc: "Launch voice-only conversations with live lip-sync, challenge friends across 15 playable games, or queue mood-based music & ambient soundscapes.",
  },
];

const FAQS = [
  {
    q: "Is BuddyAI just another text chatbot?",
    a: "No. BuddyAI is built strictly voice-first with zero chat bubbles or conventional messaging screens. You talk naturally with a realistic 3D companion, customize outfits, play 15 multiplayer games, and discover music matched to your mood.",
  },
  {
    q: "Do I need paid API keys to try BuddyAI?",
    a: "No. BuddyAI runs out-of-the-box using browser Web Speech API fallback, bundled realistic 3D human models, all 15 games, and live Web Audio ambient soundscapes. Adding a server-side OPENAI_API_KEY upgrades voice to ultra-low-latency OpenAI Realtime WebRTC streaming.",
  },
  {
    q: "Does BuddyAI record or store my voice?",
    a: "Never by default. Audio is processed only in real time during active voice sessions, with immediate mute, interrupt, and end-call controls. You can also choose whether any approved personal memory is stored.",
  },
  {
    q: "Can I use languages like Telugu, Hindi, Tamil, or Korean?",
    a: "Yes. BuddyAI supports automatic detection and mixed-language replies (such as Telugu + English, Hindi + English, and Tamil + English), plus Kannada, Malayalam, Korean, and Spanish — with a manual override dropdown anytime.",
  },
  {
    q: "Can I actually play the commercial songs inside BuddyAI?",
    a: "BuddyAI never downloads or reproduces copyrighted audio without authorization. Original royalty-free ambient soundscapes play live directly in-app (labeled Playable In-App), while commercial recommendations open directly on Spotify or YouTube Music.",
  },
  {
    q: "Can I delete my memories or my entire account?",
    a: "Yes. Visit Settings & Privacy anytime to view, edit, pause, or delete individual approved memories, or permanently delete your entire account and associated data in one click.",
  },
];

export function LandingInfoSections() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <>
      {/* How BuddyAI Works */}
      <section id="how-it-works" className="scroll-mt-28 mx-auto max-w-7xl px-4 sm:px-6 py-20">
        <div className="text-center max-w-2xl mx-auto space-y-3 mb-12">
          <span className="inline-flex items-center gap-2 rounded-full border border-violet-300/20 bg-violet-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-violet-200">
            How BuddyAI Works
          </span>
          <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight">
            Three steps into your <span className="text-gradient">universe</span>.
          </h2>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {STEPS.map((s) => (
            <div key={s.num} className="glass-panel glass-panel-hover rounded-3xl p-7 space-y-4">
              <span className="font-display text-4xl font-bold text-gradient">{s.num}</span>
              <h3 className="font-display text-xl font-bold">{s.title}</h3>
              <p className="text-sm text-muted leading-relaxed">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Privacy & Safety */}
      <section id="privacy" className="scroll-mt-28 mx-auto max-w-7xl px-4 sm:px-6 py-12">
        <div className="grid gap-4 md:grid-cols-3">
          {[
            { icon: ShieldCheck, title: "Always Transparent AI", desc: "Your companion always stays honest that it is artificial intelligence — never pretending to be human." },
            { icon: Lock, title: "Server-Side Secrets & Auth", desc: "Passwords use PBKDF2-HMAC-SHA256 hashing, sessions use signed JWTs, and API keys never touch the browser." },
            { icon: Trash2, title: "Full Data Ownership", desc: "Consent-gated memory, zero raw audio retention by default, and one-click cascading account deletion." },
          ].map(({ icon: Icon, title, desc }) => (
            <div key={title} className="glass-panel rounded-3xl p-6 space-y-3">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-teal-500/15 text-teal-300">
                <Icon className="h-5 w-5" />
              </span>
              <h3 className="font-display text-lg font-bold">{title}</h3>
              <p className="text-xs text-muted leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* FAQs */}
      <section id="faq" className="scroll-mt-28 mx-auto max-w-4xl px-4 sm:px-6 py-20">
        <div className="text-center space-y-3 mb-10">
          <span className="inline-flex items-center gap-2 rounded-full border border-teal-300/25 bg-teal-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-teal-300">
            FAQ
          </span>
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
            Frequently asked questions
          </h2>
        </div>

        <div className="space-y-3">
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={item.q} className="glass-panel rounded-2xl overflow-hidden">
                <button
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="w-full flex items-center justify-between gap-4 px-6 py-4 text-left font-semibold text-sm hover:bg-white/[0.03] transition"
                >
                  <span>{item.q}</span>
                  <ChevronDown className={`h-4 w-4 shrink-0 text-violet-300 transition-transform ${isOpen ? "rotate-180" : ""}`} />
                </button>
                {isOpen && (
                  <div className="px-6 pb-5 text-xs sm:text-sm text-muted leading-relaxed border-t border-white/5 pt-3">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Final Enter Universe CTA */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 pb-20">
        <div className="relative overflow-hidden glass-panel rounded-[2.5rem] px-6 py-16 sm:px-14 text-center space-y-6">
          <div className="pointer-events-none absolute -top-20 left-1/3 h-64 w-64 rounded-full bg-violet-600/25 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 right-1/3 h-64 w-64 rounded-full bg-teal-400/20 blur-3xl" />
          <span className="relative inline-flex items-center gap-2 rounded-full border border-violet-300/25 bg-violet-500/10 px-4 py-1.5 text-xs font-semibold text-violet-200">
            <Sparkles className="h-3.5 w-3.5 text-teal-300" />
            Ready to step inside?
          </span>
          <h2 className="relative font-display text-4xl sm:text-6xl font-bold tracking-tight">
            Enter your <span className="text-gradient">BuddyAI</span> universe.
          </h2>
          <p className="relative text-sm sm:text-base text-muted max-w-xl mx-auto">
            Create your realistic avatar, name your companion, and start a natural voice conversation in seconds.
          </p>
          <div className="relative flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link href="/onboarding" className="btn-primary inline-flex items-center gap-2 rounded-full px-8 py-4 text-sm font-bold">
              Enter Universe <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/voice" className="btn-ghost inline-flex items-center gap-2 rounded-full px-6 py-4 text-sm font-semibold">
              <Mic className="h-4 w-4 text-teal-300" /> Talk to Nova
            </Link>
          </div>
        </div>
      </section>

      {/* Rich Footer */}
      <footer className="border-t border-white/10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4 text-xs">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-teal-400 text-white">
                <Sparkles className="h-4 w-4" />
              </span>
              <span className="font-display text-lg font-bold">
                Buddy<span className="text-gradient">AI</span>
              </span>
            </div>
            <p className="text-muted leading-relaxed">
              An immersive voice-first AI companion universe built with transparency, creativity, and privacy.
            </p>
          </div>

          <div className="space-y-2">
            <p className="font-bold uppercase tracking-wider text-foreground/80">Explore</p>
            <div className="flex flex-col gap-1.5 text-muted">
              <Link href="/home" className="hover:text-foreground">Dashboard (/home)</Link>
              <Link href="/voice" className="hover:text-foreground">Voice Companion</Link>
              <Link href="/games" className="hover:text-foreground">Games Lounge</Link>
              <Link href="/music" className="hover:text-foreground">Music Lounge</Link>
            </div>
          </div>

          <div className="space-y-2">
            <p className="font-bold uppercase tracking-wider text-foreground/80">Studio</p>
            <div className="flex flex-col gap-1.5 text-muted">
              <Link href="/studio/avatar" className="hover:text-foreground">My Avatar Creator</Link>
              <Link href="/studio/buddy" className="hover:text-foreground">My Buddy Creator</Link>
              <Link href="/studio/wardrobe" className="hover:text-foreground">Fashion Wardrobe</Link>
              <Link href="/studio/designer" className="hover:text-foreground">Custom Outfit Designer</Link>
            </div>
          </div>

          <div className="space-y-2">
            <p className="font-bold uppercase tracking-wider text-foreground/80">Account &amp; Safety</p>
            <div className="flex flex-col gap-1.5 text-muted">
              <Link href="/auth" className="hover:text-foreground">Sign In / Register</Link>
              <Link href="/onboarding" className="hover:text-foreground">Onboarding</Link>
              <Link href="/settings" className="hover:text-foreground">Privacy &amp; Memory</Link>
              <a href="#faq" className="hover:text-foreground">FAQs</a>
            </div>
          </div>
        </div>
        <div className="border-t border-white/5 py-5 text-center text-[11px] text-muted">
          BuddyAI • Always transparent artificial intelligence • Consent-based memory • Zero raw voice storage by default
        </div>
      </footer>
    </>
  );
}
