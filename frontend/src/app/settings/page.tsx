"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  Brain,
  Edit3,
  LogOut,
  Mic,
  Music2,
  Plus,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  User,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { apiRequest } from "@/lib/api";
import { useApp } from "@/lib/app-context";
import { MUSIC_STYLES } from "@/lib/music-catalog";

export default function SettingsPage() {
  const {
    user,
    buddy,
    theme,
    setTheme,
    updateNames,
    persona,
    updatePersona,
    savedAppearances,
    applyAppearance,
    deleteAppearance,
    savedOutfits,
    memories,
    memoryConsent,
    setMemoryConsent,
    addMemory,
    updateMemoryItem,
    toggleMemory,
    deleteMemory,
    logout,
    backendOnline,
    showToast,
  } = useApp();

  const [preferredName, setPreferredName] = useState(user?.preferred_name || "Friend");
  const [nickname, setNickname] = useState(user?.nickname || "");
  const [companionName, setCompanionName] = useState(user?.companion_name || buddy.name || "Nova");
  const [memKey, setMemKey] = useState("");
  const [memValue, setMemValue] = useState("");
  const [memCategory, setMemCategory] = useState("preference");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");

  const handleSaveNames = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateNames(preferredName.trim() || "Friend", companionName.trim() || "Nova", nickname.trim() || undefined);
  };

  const handleAddMemory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!memKey.trim() || !memValue.trim()) return;
    await addMemory(memCategory, memKey.trim(), memValue.trim(), memoryConsent);
    setMemKey("");
    setMemValue("");
  };

  const toggleGenre = (g: string) => {
    const next = persona.preferred_genres.includes(g)
      ? persona.preferred_genres.filter((x) => x !== g)
      : [...persona.preferred_genres, g];
    updatePersona({ preferred_genres: next });
  };

  const handleDeleteAccount = async () => {
    if (!confirm("Permanently delete your account and ALL personal data? This cannot be undone.")) return;
    if (backendOnline) {
      await apiRequest("/api/auth/account", { method: "DELETE" }).catch(() => {});
    }
    localStorage.removeItem("buddyai_universe_v4");
    logout();
    showToast("Account and local data deleted.");
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-4xl font-bold">Personalization &amp; Privacy</h1>
            <p className="text-xs text-muted mt-1">
              Manage names, AI personality, voice, saved appearances, consent-based memories, and privacy controls.
            </p>
          </div>
          {user && (
            <button onClick={logout} className="btn-ghost inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold">
              <LogOut className="h-3.5 w-3.5" /> Sign Out
            </button>
          )}
        </div>

        {/* Profile & Naming */}
        <form onSubmit={handleSaveNames} className="glass-panel rounded-3xl p-6 space-y-4">
          <h2 className="font-display text-xl font-bold flex items-center gap-2">
            <User className="h-5 w-5 text-violet-300" /> Profile &amp; Naming
          </h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <label className="space-y-1">
              <span className="text-xs font-semibold text-muted">Preferred Name</span>
              <input value={preferredName} onChange={(e) => setPreferredName(e.target.value)} className="w-full rounded-2xl border border-violet-300/15 bg-black/15 px-4 py-2.5 text-sm outline-none focus:border-teal-400" />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold text-muted">Nickname</span>
              <input value={nickname} onChange={(e) => setNickname(e.target.value)} placeholder="Optional" className="w-full rounded-2xl border border-violet-300/15 bg-black/15 px-4 py-2.5 text-sm outline-none focus:border-teal-400" />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold text-muted">AI Companion Name</span>
              <input value={companionName} onChange={(e) => setCompanionName(e.target.value)} className="w-full rounded-2xl border border-violet-300/15 bg-black/15 px-4 py-2.5 text-sm outline-none focus:border-teal-400" />
            </label>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-2 text-xs">
              <span className="text-muted">Theme:</span>
              {(["dark", "light"] as const).map((t) => (
                <button key={t} type="button" onClick={() => setTheme(t)} className={`rounded-full px-3.5 py-1 font-semibold capitalize ${theme === t ? "bg-violet-600 text-white" : "bg-white/[0.06] text-muted"}`}>
                  {t}
                </button>
              ))}
            </div>
            <button type="submit" className="btn-primary inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-semibold">
              <Save className="h-3.5 w-3.5" /> Save Changes
            </button>
          </div>
        </form>

        {/* Voice & Companion Personality */}
        <div className="glass-panel rounded-3xl p-6 space-y-5">
          <h2 className="font-display text-xl font-bold flex items-center gap-2">
            <Mic className="h-5 w-5 text-teal-300" /> Voice &amp; Companion Personality
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="space-y-1">
              <span className="text-xs font-semibold text-muted">Companion Voice Tone</span>
              <select value={persona.voice_id} onChange={(e) => updatePersona({ voice_id: e.target.value })} className="w-full rounded-2xl border border-violet-300/15 bg-surface-elevated px-4 py-2.5 text-sm capitalize outline-none">
                {["coral", "sage", "verse", "shimmer", "echo", "alloy"].map((v) => <option key={v} value={v}>{v}</option>)}
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold text-muted">Personality Preset</span>
              <select value={persona.personality_preset} onChange={(e) => updatePersona({ personality_preset: e.target.value })} className="w-full rounded-2xl border border-violet-300/15 bg-surface-elevated px-4 py-2.5 text-sm outline-none">
                <option value="best_friend">Best Friend (Warm, Funny &amp; Playful)</option>
                <option value="hype_coach">Hype Squad (Energetic &amp; Uplifting)</option>
                <option value="chill_confidant">Chill Listener (Calm &amp; Supportive)</option>
                <option value="comedy_roaster">Playful Roaster (Kind Teasing)</option>
              </select>
            </label>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <MiniRange label="Warmth" value={persona.warmth_level} onChange={(v) => updatePersona({ warmth_level: v })} />
            <MiniRange label="Humor" value={persona.humor_level} onChange={(v) => updatePersona({ humor_level: v })} />
            <MiniRange label="Playful Sarcasm" value={persona.sarcasm_level} onChange={(v) => updatePersona({ sarcasm_level: v })} />
          </div>
        </div>

        {/* Favourite Music & Genres */}
        <div className="glass-panel rounded-3xl p-6 space-y-3">
          <h2 className="font-display text-xl font-bold flex items-center gap-2">
            <Music2 className="h-5 w-5 text-purple-300" /> Favourite Music Genres
          </h2>
          <div className="flex flex-wrap gap-2">
            {MUSIC_STYLES.map((g) => {
              const active = persona.preferred_genres.includes(g);
              return (
                <button key={g} onClick={() => toggleGenre(g)} className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${active ? "bg-gradient-to-r from-violet-600 to-teal-500 text-white" : "bg-white/[0.06] text-muted hover:text-foreground"}`}>
                  {g}
                </button>
              );
            })}
          </div>
        </div>

        {/* Saved Appearances & Outfits */}
        <div className="glass-panel rounded-3xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-xl font-bold flex items-center gap-2">
              <Bookmark className="h-5 w-5 text-teal-300" /> Saved Appearances &amp; Outfits
            </h2>
            <Link href="/studio/outfits" className="text-xs font-semibold text-violet-300 hover:underline">
              Open Closet ({savedOutfits.length}) →
            </Link>
          </div>
          {savedAppearances.length === 0 ? (
            <p className="text-xs text-muted">Save multiple looks inside <Link href="/studio/avatar" className="text-teal-300 underline">My Avatar Studio</Link> or <Link href="/studio/buddy" className="text-teal-300 underline">My Buddy Studio</Link>.</p>
          ) : (
            <div className="grid gap-2.5 sm:grid-cols-2">
              {savedAppearances.map((a) => (
                <div key={a.id} className="flex items-center justify-between rounded-2xl bg-white/[0.04] px-4 py-2.5 text-xs">
                  <div>
                    <p className="font-semibold flex items-center gap-1.5"><Sparkles className="h-3.5 w-3.5 text-teal-300" /> {a.label}</p>
                    <p className="text-[11px] text-muted capitalize">{a.role}</p>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => applyAppearance(a.id)} className="rounded-full bg-violet-500/20 px-3 py-1 text-[10px] font-semibold text-violet-300">Apply</button>
                    <button onClick={() => deleteAppearance(a.id)} className="text-muted hover:text-rose-400 p-1"><Trash2 className="h-3.5 w-3.5" /></button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Consent-Based Memory Manager (View, Edit, Pause, Delete) */}
        <div className="glass-panel rounded-3xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-xl font-bold flex items-center gap-2">
              <Brain className="h-5 w-5 text-violet-300" /> Consent-Based Memory
            </h2>
            <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input type="checkbox" checked={memoryConsent} onChange={(e) => setMemoryConsent(e.target.checked)} className="accent-teal-400 h-4 w-4" />
              Allow Approved Memories
            </label>
          </div>

          <form onSubmit={handleAddMemory} className="grid gap-2 sm:grid-cols-12">
            <select value={memCategory} onChange={(e) => setMemCategory(e.target.value)} className="sm:col-span-3 rounded-full border border-violet-300/15 bg-surface-elevated px-3 py-2 text-xs outline-none">
              <option value="preference">Preference</option>
              <option value="music">Music</option>
              <option value="language">Language</option>
              <option value="activity">Activity</option>
              <option value="style">Fashion Style</option>
            </select>
            <input value={memKey} onChange={(e) => setMemKey(e.target.value)} placeholder="Label (e.g. Favorite Artist)" className="sm:col-span-4 rounded-full border border-violet-300/15 bg-black/15 px-4 py-2 text-xs outline-none" />
            <input value={memValue} onChange={(e) => setMemValue(e.target.value)} placeholder="Value" className="sm:col-span-3 rounded-full border border-violet-300/15 bg-black/15 px-4 py-2 text-xs outline-none" />
            <button type="submit" disabled={!memoryConsent} className="sm:col-span-2 btn-primary inline-flex items-center justify-center gap-1 rounded-full py-2 text-xs font-semibold disabled:opacity-40">
              <Plus className="h-3.5 w-3.5" /> Add
            </button>
          </form>

          {memories.length === 0 ? (
            <p className="text-xs text-muted py-2">No personal memories stored. Nothing is saved without your explicit consent.</p>
          ) : (
            <div className="space-y-2">
              {memories.map((m) => (
                <div key={m.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white/[0.04] px-4 py-2.5 text-xs">
                  {editingId === m.id ? (
                    <div className="flex flex-1 gap-2">
                      <input value={editValue} onChange={(e) => setEditValue(e.target.value)} className="flex-1 rounded-full border border-teal-400/50 bg-black/20 px-3 py-1 text-xs outline-none" />
                      <button onClick={() => { updateMemoryItem(m.id, m.key, editValue); setEditingId(null); }} className="rounded-full bg-teal-500/20 px-3 py-1 text-[10px] font-semibold text-teal-300">Save</button>
                    </div>
                  ) : (
                    <div>
                      <span className="font-bold">{m.key}:</span> {m.value}
                      <span className="ml-2 rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-muted">{m.category}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <button onClick={() => { setEditingId(m.id); setEditValue(m.value); }} aria-label="Edit memory" className="text-muted hover:text-violet-300 p-1">
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button onClick={() => toggleMemory(m.id)} className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${m.is_enabled ? "bg-teal-500/20 text-teal-300" : "bg-white/10 text-muted"}`}>
                      {m.is_enabled ? "Active" : "Paused"}
                    </button>
                    <button onClick={() => deleteMemory(m.id)} aria-label="Delete memory" className="text-muted hover:text-rose-400 p-1">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Account Deletion & Privacy */}
        <div className="glass-panel rounded-3xl p-6 space-y-3 border border-rose-500/25">
          <h2 className="font-display text-lg font-bold flex items-center gap-2 text-rose-400">
            <ShieldCheck className="h-5 w-5" /> Privacy &amp; Account Deletion
          </h2>
          <p className="text-xs text-muted">
            BuddyAI is always transparent that your companion is artificial intelligence. Raw voice audio is never stored by default. Deleting your account permanently removes your profile, characters, outfits, playlists, and approved memories.
          </p>
          <button onClick={handleDeleteAccount} className="inline-flex items-center gap-2 rounded-full bg-rose-600/20 border border-rose-500/40 px-4 py-2 text-xs font-semibold text-rose-400 hover:bg-rose-600/30 transition">
            <Trash2 className="h-3.5 w-3.5" /> Delete My Account &amp; All Data
          </button>
        </div>
      </div>
    </AppShell>
  );
}

function MiniRange({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs">
        <span className="font-medium">{label}</span>
        <span className="text-muted tabular-nums">{Math.round(value * 100)}%</span>
      </div>
      <input type="range" min={0} max={1} step={0.05} value={value} onChange={(e) => onChange(parseFloat(e.target.value))} className="w-full accent-teal-400 h-1.5 cursor-pointer" />
    </div>
  );
}
