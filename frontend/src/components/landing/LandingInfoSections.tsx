"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronDown,
  Code2,
  Lock,
  Mic,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";

const STEPS = [
  {
    num: "01",
    title: "Choose names & vibe",
    desc: "Pick what to be called, name your AI best friend, and choose your starting language and voice tone.",
  },
  {
    num: "02",
    title: "Style both characters",
    desc: "Make My Avatar and My Buddy feel like yours — adjust face, hair colors, eyewear, and fashion styles.",
  },
  {
    num: "03",
    title: "Talk, play & listen",
    desc: "Jump into natural voice chats, play 15 games with friends, or unwind with music matched to your mood.",
  },
];

const TECH_STACK = [
  { name: "Next.js 15 & React 19", role: "Responsive web app & fast routing" },
  { name: "Three.js & glTF/GLB", role: "Real-time 3D characters, IBL lighting & blendshapes" },
  { name: "FastAPI & WebSockets", role: "REST APIs, ephemeral voice sessions & live game rooms" },
  { name: "PostgreSQL & SQLAlchemy", role: "22-table relational schema with Alembic migrations" },
  { name: "OpenAI Realtime (Optional)", role: "Low-latency server-side WebRTC voice integration" },
  { name: "Web Audio & Web Speech", role: "In-app ambient soundscapes & browser voice fallback" },
];

const FAQS = [
  {
    q: "Do I need paid API keys to use BuddyAI?",
    a: "No. Everything deploys and runs without third-party API keys — using built-in browser speech fallback for voice, bundled 3D human models, all 15 playable games, and original in-app ambient music. Adding a server-side OPENAI_API_KEY upgrades voice to natural, ultra-low-latency OpenAI Realtime streaming.",
  },
  {
    q: "Are my API keys or passwords ever exposed?",
    a: "Never. Any optional API keys (OpenAI, Spotify, YouTube) live strictly on the backend server. Passwords are hashed with PBKDF2-HMAC-SHA256, and login sessions use signed JWT tokens.",
  },
  {
    q: "How does voice privacy work?",
    a: "BuddyAI does not record or store raw voice audio by default. Voice sessions run live in real time with immediate mute, interrupt, and end-call controls. When OpenAI Realtime is enabled server-side, audio streams securely via short-lived ephemeral session tokens.",
  },
  {
    q: "What music can actually play inside the app?",
    a: "Tracks labeled Playable Now are original royalty-free ambient soundscapes generated live in your browser. Commercial songs are clearly labeled as external recommendations and open on Spotify or YouTube Music — BuddyAI never downloads or plays copyrighted music without authorization.",
  },
  {
    q: "Does BuddyAI pretend to be human?",
    a: "No. BuddyAI is always transparent that your companion is artificial intelligence. It is designed to be warm, playful, funny, and supportive while staying honest about what it is.",
  },
  {
    q: "Can I control or delete my saved memories and account?",
    a: "Yes. Memory storage is strictly opt-in. From Settings & Privacy you can view, edit, pause, or delete any saved memory — or permanently delete your entire account and data in one click.",
  },
];

export function LandingInfoSections() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [modal, setModal] = useState<"privacy" | "terms" | null>(null);

  return (
    <>
      {/* How BuddyAI Works */}
      <section id="how-it-works" className="scroll-mt-28 mx-auto max-w-7xl px-4 sm:px-6 py-20">
        <div className="text-center max-w-2xl mx-auto space-y-3 mb-12">
          <span className="inline-flex items-center gap-2 rounded-full border border-violet-300/20 bg-violet-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-violet-200">
            How It Works
          </span>
          <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight">
            Three simple steps to <span className="text-gradient">get started</span>.
          </h2>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {STEPS.map((s) => (
            <div key={s.num} className="glass-panel glass-panel-hover rounded-3xl p-7 space-y-3.5">
              <span className="font-display text-4xl font-bold text-gradient">{s.num}</span>
              <h3 className="font-display text-xl font-bold">{s.title}</h3>
              <p className="text-sm text-muted leading-relaxed">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Privacy & Safety */}
      <section id="privacy" className="scroll-mt-28 mx-auto max-w-7xl px-4 sm:px-6 py-10">
        <div className="grid gap-4 md:grid-cols-3">
          {[
            { icon: ShieldCheck, title: "Always Honest AI", desc: "Your companion always stays transparent that it is AI — playful, supportive, and never misleading." },
            { icon: Lock, title: "Protected by Design", desc: "Secure sign-in, encrypted password hashing, and private 6-letter codes for multiplayer rooms." },
            { icon: Trash2, title: "You Own Your Data", desc: "Memories require your consent. Edit, pause, or permanently delete your account anytime." },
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

      {/* Separate Developer Technology Section */}
      <section id="technology" className="scroll-mt-28 mx-auto max-w-7xl px-4 sm:px-6 py-16">
        <div className="glass-panel rounded-[2rem] p-7 sm:p-10 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-muted">
                <Code2 className="h-3.5 w-3.5 text-teal-300" /> For Developers
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-bold">Under the hood</h2>
            </div>
            <a
              href="https://github.com/JAHNAVI-CHINTAM/BuddyAI"
              target="_blank"
              rel="noreferrer"
              className="btn-ghost rounded-full px-4 py-2 text-xs font-semibold"
            >
              View Source on GitHub →
            </a>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {TECH_STACK.map((t) => (
              <div key={t.name} className="rounded-2xl bg-white/[0.03] border border-white/10 p-4">
                <p className="text-sm font-bold text-foreground">{t.name}</p>
                <p className="text-xs text-muted mt-1">{t.role}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQs */}
      <section id="faq" className="scroll-mt-28 mx-auto max-w-4xl px-4 sm:px-6 py-16">
        <div className="text-center space-y-3 mb-10">
          <span className="inline-flex items-center gap-2 rounded-full border border-teal-300/25 bg-teal-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-teal-300">
            FAQs
          </span>
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
            Good to know before you start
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

      {/* Final CTA */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 pb-20">
        <div className="relative overflow-hidden glass-panel rounded-[2.5rem] px-6 py-16 sm:px-14 text-center space-y-6">
          <div className="pointer-events-none absolute -top-20 left-1/3 h-64 w-64 rounded-full bg-violet-600/25 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 right-1/3 h-64 w-64 rounded-full bg-teal-400/20 blur-3xl" />
          <h2 className="relative font-display text-4xl sm:text-6xl font-bold tracking-tight">
            Ready to enter <span className="text-gradient">BuddyAI</span>?
          </h2>
          <p className="relative text-sm sm:text-base text-muted max-w-xl mx-auto">
            Create your character, meet Nova, and explore a warmer, more playful AI universe.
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

      {/* Polished Footer */}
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
              A living voice-first AI companion universe — realistic 3D characters, fashion, games, and mood music.
            </p>
          </div>

          <div className="space-y-2">
            <p className="font-bold uppercase tracking-wider text-foreground/80">Product</p>
            <div className="flex flex-col gap-1.5 text-muted">
              <Link href="/home" className="hover:text-foreground">Dashboard</Link>
              <Link href="/voice" className="hover:text-foreground">Voice Companion</Link>
              <Link href="/studio/wardrobe" className="hover:text-foreground">Fashion Studio</Link>
              <Link href="/games" className="hover:text-foreground">Games Lounge</Link>
              <Link href="/music" className="hover:text-foreground">Music Lounge</Link>
            </div>
          </div>

          <div className="space-y-2">
            <p className="font-bold uppercase tracking-wider text-foreground/80">Legal &amp; Safety</p>
            <div className="flex flex-col items-start gap-1.5 text-muted">
              <button onClick={() => setModal("privacy")} className="hover:text-foreground">Privacy Policy</button>
              <button onClick={() => setModal("terms")} className="hover:text-foreground">Terms of Service</button>
              <Link href="/settings" className="hover:text-foreground">Manage Memories &amp; Data</Link>
              <a href="#faq" className="hover:text-foreground">FAQs</a>
            </div>
          </div>

          <div className="space-y-2">
            <p className="font-bold uppercase tracking-wider text-foreground/80">Contact &amp; Social</p>
            <div className="flex flex-col gap-1.5 text-muted">
              <a href="https://github.com/JAHNAVI-CHINTAM/BuddyAI" target="_blank" rel="noreferrer" className="hover:text-foreground">
                GitHub — JAHNAVI-CHINTAM/BuddyAI
              </a>
              <a href="https://github.com/JAHNAVI-CHINTAM/BuddyAI/issues" target="_blank" rel="noreferrer" className="hover:text-foreground">
                Report an Issue / Contact
              </a>
              <span className="text-[11px] text-muted/80">Social profiles coming soon</span>
            </div>
          </div>
        </div>
        <div className="border-t border-white/5 py-5 text-center text-[11px] text-muted">
          © {new Date().getFullYear()} BuddyAI • Always transparent AI • Built with privacy &amp; consent first
        </div>
      </footer>

      {/* Privacy Policy / Terms Modal */}
      {modal && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm" onClick={() => setModal(null)}>
          <div className="glass-panel max-w-lg w-full rounded-3xl p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="font-display text-2xl font-bold">
                {modal === "privacy" ? "Privacy Policy" : "Terms of Service"}
              </h3>
              <button onClick={() => setModal(null)} aria-label="Close dialog" className="rounded-full p-2 hover:bg-white/10">
                <X className="h-4 w-4" />
              </button>
            </div>
            {modal === "privacy" ? (
              <div className="space-y-2.5 text-xs sm:text-sm text-muted leading-relaxed">
                <p>BuddyAI collects only the account details you provide (email, username, preferred names) and personalization settings you choose.</p>
                <p>Raw voice recordings are not stored by default. Approved memories are saved only when you explicitly opt in and can be edited, paused, or deleted inside Settings.</p>
                <p>When optional third-party providers (such as OpenAI Realtime) are enabled server-side, live audio is processed in real time to generate responses.</p>
              </div>
            ) : (
              <div className="space-y-2.5 text-xs sm:text-sm text-muted leading-relaxed">
                <p>BuddyAI provides an AI companion experience for entertainment, creativity, games, and music discovery. Your companion is artificial intelligence — not a human or licensed professional.</p>
                <p>Use respectful language when naming characters, joining rooms, or uploading inspiration images. BuddyAI&apos;s original stylized 3D characters can be customized and exported as .GLB files directly in your browser.</p>
                <p>External music links open authorized services (Spotify, YouTube Music); BuddyAI never distributes copyrighted audio without permission.</p>
              </div>
            )}
            <button onClick={() => setModal(null)} className="btn-primary rounded-full px-5 py-2 text-xs font-bold">
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}
