"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, ShieldCheck, Sparkles } from "lucide-react";
import { useApp } from "@/lib/app-context";
import { MUSIC_STYLES } from "@/lib/music-catalog";

const LANGUAGES = [
  { code: "en", label: "English" },
  { code: "te", label: "Telugu / తెలుగు" },
  { code: "te-en", label: "Telugu + English" },
  { code: "hi", label: "Hindi / हिन्दी" },
  { code: "hi-en", label: "Hindi + English" },
  { code: "ta", label: "Tamil / தமிழ்" },
  { code: "ta-en", label: "Tamil + English" },
  { code: "kn", label: "Kannada / ಕನ್ನಡ" },
  { code: "ml", label: "Malayalam / മലയാളം" },
  { code: "ko", label: "Korean / 한국어" },
  { code: "es", label: "Spanish / Español" },
];

const VOICES = [
  { id: "coral", label: "Coral", vibe: "Warm, upbeat bestie" },
  { id: "sage", label: "Sage", vibe: "Calm & grounded" },
  { id: "verse", label: "Verse", vibe: "Expressive & witty" },
  { id: "shimmer", label: "Shimmer", vibe: "Bright & playful" },
  { id: "echo", label: "Echo", vibe: "Smooth & chill" },
  { id: "alloy", label: "Alloy", vibe: "Balanced & natural" },
];

const PERSONALITIES = [
  { id: "best_friend", label: "Best Friend", desc: "Warm, funny, supportive & lightly sarcastic" },
  { id: "hype_coach", label: "Hype Squad", desc: "Energetic, confident, uplifting & playful" },
  { id: "chill_confidant", label: "Chill Listener", desc: "Gentle, peaceful, emotionally considerate" },
  { id: "comedy_roaster", label: "Playful Roaster", desc: "Harmless teasing & witty banter (always kind)" },
];

export default function OnboardingPage() {
  const router = useRouter();
  const { user, botName, botGender, completeOnboarding } = useApp();

  const [step, setStep] = useState(0);
  const [preferredName, setPreferredName] = useState(user?.preferred_name || "");
  const [nickname, setNickname] = useState(user?.nickname || "");
  const [companionName, setCompanionName] = useState(user?.companion_name || botName || "Nova");
  const [selectedGender, setSelectedGender] = useState<"female" | "male">(botGender);
  const [language, setLanguage] = useState("en");
  const [voiceId, setVoiceId] = useState("coral");
  const [personality, setPersonality] = useState("best_friend");
  const [genres, setGenres] = useState<string[]>(["Pop", "Indie", "Lo-fi"]);
  const [memoryConsent, setMemoryConsent] = useState(false);
  const [disclosureAck, setDisclosureAck] = useState(true);

  const toggleGenre = (g: string) =>
    setGenres((prev) => (prev.includes(g) ? prev.filter((x) => x !== g) : [...prev, g]));

  const finish = async () => {
    await completeOnboarding({
      preferred_name: preferredName.trim() || "Friend",
      nickname: nickname.trim() || undefined,
      companion_name: companionName.trim() || "Nova",
      bot_gender: selectedGender,
      primary_language: language,
      voice_id: voiceId,
      personality_preset: personality,
      preferred_genres: genres,
      memory_consent_enabled: memoryConsent,
      external_ai_disclosure_ack: disclosureAck,
    });
    router.push("/home");
  };

  return (
    <div className="min-h-screen aura-bg text-foreground flex items-center justify-center p-4">
      <div className="w-full max-w-2xl glass-panel rounded-[2rem] p-7 sm:p-10 space-y-6">
        {/* Progress */}
        <div className="flex items-center justify-between">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-pink-400">
            <Sparkles className="h-4 w-4" /> Step {step + 1} of 3
          </div>
          <div className="flex gap-1.5">
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className={`h-1.5 rounded-full transition-all ${i <= step ? "w-8 bg-gradient-to-r from-pink-500 to-violet-500" : "w-3 bg-white/15"}`}
              />
            ))}
          </div>
        </div>

        {step === 0 && (
          <div className="space-y-5">
            <div>
              <h1 className="font-display text-3xl sm:text-4xl font-bold">First, let&apos;s make it personal.</h1>
              <p className="mt-2 text-sm text-muted">
                Tell us what to call you and give your AI best friend a name you love. You can change both anytime.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="space-y-1.5">
                <span className="text-xs font-semibold text-muted">What should I call you?</span>
                <input
                  value={preferredName}
                  onChange={(e) => setPreferredName(e.target.value)}
                  placeholder="e.g. Ananya, Aarav, Sam"
                  className="w-full rounded-2xl border border-white/15 bg-black/5 dark:bg-white/5 px-4 py-3 text-sm outline-none focus:border-pink-500"
                />
              </label>
              <label className="space-y-1.5">
                <span className="text-xs font-semibold text-muted">Fun nickname (optional)</span>
                <input
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  placeholder="e.g. Annie, Ace"
                  className="w-full rounded-2xl border border-white/15 bg-black/5 dark:bg-white/5 px-4 py-3 text-sm outline-none focus:border-pink-500"
                />
              </label>
            </div>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-muted">Name your AI Companion</span>
              <input
                value={companionName}
                onChange={(e) => setCompanionName(e.target.value)}
                placeholder="e.g. Nova, Aria, Leo, Kabir"
                className="w-full rounded-2xl border border-white/15 bg-black/5 dark:bg-white/5 px-4 py-3 text-sm outline-none focus:border-pink-500"
              />
            </label>
            <div className="flex flex-wrap gap-2">
              {["Nova", "Aria", "Milo", "Zara", "Kabir", "Sora"].map((n) => (
                <button
                  key={n}
                  onClick={() => setCompanionName(n)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    companionName === n ? "bg-gradient-to-r from-pink-500 to-violet-600 text-white" : "bg-black/5 dark:bg-white/5 text-muted"
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
            <div>
              <span className="block text-xs font-semibold text-muted mb-2">Choose Bot Type</span>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedGender("female")}
                  className={`rounded-2xl border py-3 text-sm font-semibold transition ${
                    selectedGender === "female" ? "border-pink-500 bg-pink-500/15 text-pink-300" : "border-white/10 bg-black/5 dark:bg-white/5 text-muted"
                  }`}
                >
                  Female Bot
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedGender("male")}
                  className={`rounded-2xl border py-3 text-sm font-semibold transition ${
                    selectedGender === "male" ? "border-cyan-400 bg-cyan-500/15 text-cyan-300" : "border-white/10 bg-black/5 dark:bg-white/5 text-muted"
                  }`}
                >
                  Male Bot
                </button>
              </div>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-5">
            <div>
              <h1 className="font-display text-3xl font-bold">Voice, Language &amp; Vibe</h1>
              <p className="mt-1 text-sm text-muted">
                {companionName || "Your buddy"} automatically detects spoken languages &amp; mixed slang — pick your starting vibe.
              </p>
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-muted mb-2">Starting Language</p>
              <div className="flex flex-wrap gap-2">
                {LANGUAGES.map((l) => (
                  <button
                    key={l.code}
                    onClick={() => setLanguage(l.code)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      language === l.code ? "bg-gradient-to-r from-pink-500 to-violet-600 text-white" : "bg-black/5 dark:bg-white/5 text-muted"
                    }`}
                  >
                    {l.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-muted mb-2">Voice Style</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {VOICES.map((v) => (
                  <button
                    key={v.id}
                    onClick={() => setVoiceId(v.id)}
                    className={`rounded-2xl p-3 text-left transition border ${
                      voiceId === v.id ? "border-pink-500 bg-pink-500/10" : "border-white/10 bg-black/5 dark:bg-white/5"
                    }`}
                  >
                    <div className="text-sm font-semibold">{v.label}</div>
                    <div className="text-[11px] text-muted">{v.vibe}</div>
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-muted mb-2">Personality</p>
              <div className="grid sm:grid-cols-2 gap-2">
                {PERSONALITIES.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => setPersonality(p.id)}
                    className={`rounded-2xl p-3 text-left transition border ${
                      personality === p.id ? "border-violet-500 bg-violet-500/10" : "border-white/10 bg-black/5 dark:bg-white/5"
                    }`}
                  >
                    <div className="text-sm font-semibold">{p.label}</div>
                    <div className="text-[11px] text-muted">{p.desc}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <div>
              <h1 className="font-display text-3xl font-bold">Music Tastes &amp; Privacy</h1>
              <p className="mt-1 text-sm text-muted">Pick a few genres you enjoy and choose your memory consent.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {MUSIC_STYLES.map((g) => (
                <button
                  key={g}
                  onClick={() => toggleGenre(g)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    genres.includes(g) ? "bg-gradient-to-r from-amber-400 to-pink-500 text-white" : "bg-black/5 dark:bg-white/5 text-muted"
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>

            <div className="space-y-3 pt-2">
              <label className="flex items-start gap-3 rounded-2xl border border-white/15 bg-black/5 dark:bg-white/5 p-4 cursor-pointer">
                <input
                  type="checkbox"
                  checked={memoryConsent}
                  onChange={(e) => setMemoryConsent(e.target.checked)}
                  className="mt-1 accent-pink-500 h-4 w-4"
                />
                <div className="text-xs leading-relaxed">
                  <span className="block font-semibold text-sm">Enable Consent-Based Memory (Optional)</span>
                  Let {companionName || "your buddy"} remember approved names, language preferences, favorite music, and activities.
                  You can inspect, edit, pause, or delete every memory anytime. Raw voice audio is never stored.
                </div>
              </label>

              <label className="flex items-start gap-3 rounded-2xl border border-violet-500/30 bg-violet-500/10 p-4 cursor-pointer">
                <input
                  type="checkbox"
                  checked={disclosureAck}
                  onChange={(e) => setDisclosureAck(e.target.checked)}
                  className="mt-1 accent-violet-500 h-4 w-4"
                />
                <div className="text-xs leading-relaxed">
                  <span className="flex items-center gap-1.5 font-semibold text-sm text-violet-300">
                    <ShieldCheck className="h-4 w-4" /> AI Transparency Notice
                  </span>
                  I understand {companionName || "my companion"} is artificial intelligence. When voice realtime API keys are
                  configured on the server, spoken audio is processed in real time by the external voice provider.
                </div>
              </label>
            </div>
          </div>
        )}

        {/* Controls */}
        <div className="flex items-center justify-between pt-2">
          <button
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            disabled={step === 0}
            className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium text-muted hover:text-foreground disabled:opacity-30"
          >
            <ArrowLeft className="h-4 w-4" /> Back
          </button>

          {step < 2 ? (
            <button
              onClick={() => setStep((s) => s + 1)}
              className="btn-primary inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-semibold"
            >
              Continue <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              onClick={finish}
              disabled={!disclosureAck}
              className="btn-primary inline-flex items-center gap-2 rounded-full px-7 py-2.5 text-sm font-semibold disabled:opacity-40"
            >
              Enter BuddyAI World <Check className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
