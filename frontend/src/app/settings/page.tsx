"use client";

import React, { useState } from "react";
import { Brain, LogOut, Mic, Plus, Save, ShieldCheck, Trash2, User } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { apiRequest } from "@/lib/api";
import { useApp } from "@/lib/app-context";

export default function SettingsPage() {
  const {
    user,
    botName,
    botGender,
    setBotGender,
    theme,
    setTheme,
    updateNames,
    memories,
    memoryConsent,
    setMemoryConsent,
    addMemory,
    toggleMemory,
    deleteMemory,
    logout,
    backendOnline,
    showToast,
  } = useApp();

  const [preferredName, setPreferredName] = useState(user?.preferred_name || "Friend");
  const [nickname, setNickname] = useState(user?.nickname || "");
  const [companionName, setCompanionName] = useState(user?.companion_name || botName || "Nova");
  const [memKey, setMemKey] = useState("");
  const [memValue, setMemValue] = useState("");
  const [memCategory, setMemCategory] = useState("preference");
  const [voiceProvider, setVoiceProvider] = useState("openai_realtime");
  const [voiceId, setVoiceId] = useState(user?.voice_id || "coral");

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

  const handleDeleteAccount = async () => {
    if (!confirm("Permanently delete your account and ALL personal data? This cannot be undone.")) return;
    if (backendOnline) {
      await apiRequest("/api/auth/account", { method: "DELETE" }).catch(() => {});
    }
    localStorage.removeItem("buddyai_local_state_v1");
    logout();
    showToast("Account and local data deleted.");
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-4xl font-bold">Settings &amp; Privacy</h1>
            <p className="text-xs text-muted mt-1">
              Manage names, voice, theme, consent-based memory, and account deletion.
            </p>
          </div>
          {user && (
            <button onClick={logout} className="glass-panel inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-muted hover:text-foreground">
              <LogOut className="h-3.5 w-3.5" /> Sign Out
            </button>
          )}
        </div>

        {/* Profile & Naming */}
        <form onSubmit={handleSaveNames} className="glass-panel rounded-3xl p-6 space-y-4">
          <h2 className="font-display text-xl font-bold flex items-center gap-2">
            <User className="h-5 w-5 text-pink-400" /> Profile &amp; Naming
          </h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <label className="space-y-1">
              <span className="text-xs font-semibold text-muted">My Name</span>
              <input value={preferredName} onChange={(e) => setPreferredName(e.target.value)} className="w-full rounded-2xl border border-white/15 bg-black/5 dark:bg-white/5 px-4 py-2.5 text-sm outline-none focus:border-pink-500" />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold text-muted">Nickname</span>
              <input value={nickname} onChange={(e) => setNickname(e.target.value)} placeholder="Optional" className="w-full rounded-2xl border border-white/15 bg-black/5 dark:bg-white/5 px-4 py-2.5 text-sm outline-none focus:border-pink-500" />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold text-muted">AI Companion Name</span>
              <input value={companionName} onChange={(e) => setCompanionName(e.target.value)} className="w-full rounded-2xl border border-white/15 bg-black/5 dark:bg-white/5 px-4 py-2.5 text-sm outline-none focus:border-pink-500" />
            </label>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-4 text-xs">
              <div className="flex items-center gap-2">
                <span className="text-muted">Bot:</span>
                {(["female", "male"] as const).map((g) => (
                  <button key={g} type="button" onClick={() => setBotGender(g)} className={`rounded-full px-3 py-1 font-semibold capitalize ${botGender === g ? (g === "female" ? "bg-pink-500 text-white" : "bg-cyan-500 text-white") : "bg-black/5 dark:bg-white/5 text-muted"}`}>
                    {g}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <span className="text-muted">Theme:</span>
                {(["dark", "light"] as const).map((t) => (
                  <button key={t} type="button" onClick={() => setTheme(t)} className={`rounded-full px-3 py-1 font-semibold capitalize ${theme === t ? "bg-violet-600 text-white" : "bg-black/5 dark:bg-white/5 text-muted"}`}>
                    {t}
                  </button>
                ))}
              </div>
            </div>
            <button type="submit" className="btn-primary inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-semibold">
              <Save className="h-3.5 w-3.5" /> Save Changes
            </button>
          </div>
        </form>

        {/* Voice Settings */}
        <div className="glass-panel rounded-3xl p-6 space-y-4">
          <h2 className="font-display text-xl font-bold flex items-center gap-2">
            <Mic className="h-5 w-5 text-violet-400" /> Voice &amp; Language Settings
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="space-y-1">
              <span className="text-xs font-semibold text-muted">Preferred Voice Engine</span>
              <select value={voiceProvider} onChange={(e) => setVoiceProvider(e.target.value)} className="w-full rounded-2xl border border-white/15 bg-surface-elevated px-4 py-2.5 text-sm outline-none">
                <option value="openai_realtime">OpenAI Realtime API (WebRTC, server key)</option>
                <option value="browser_fallback">Browser Speech API Fallback</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold text-muted">Companion Voice Tone</span>
              <select value={voiceId} onChange={(e) => setVoiceId(e.target.value)} className="w-full rounded-2xl border border-white/15 bg-surface-elevated px-4 py-2.5 text-sm outline-none">
                {["coral", "sage", "verse", "shimmer", "echo", "alloy"].map((v) => (
                  <option key={v} value={v}>{v}</option>
                ))}
              </select>
            </label>
          </div>
          <p className="text-xs text-muted">
            Raw voice recordings are <strong>never saved by default</strong>. When OpenAI Realtime is enabled server-side,
            audio streams directly via ephemeral WebRTC tokens — API keys are never exposed in frontend code.
          </p>
        </div>

        {/* Consent-Based Memory Manager */}
        <div className="glass-panel rounded-3xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-xl font-bold flex items-center gap-2">
              <Brain className="h-5 w-5 text-amber-400" /> Consent-Based Memory
            </h2>
            <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input type="checkbox" checked={memoryConsent} onChange={(e) => setMemoryConsent(e.target.checked)} className="accent-pink-500 h-4 w-4" />
              Allow Approved Memories
            </label>
          </div>

          <form onSubmit={handleAddMemory} className="grid gap-2 sm:grid-cols-12">
            <select value={memCategory} onChange={(e) => setMemCategory(e.target.value)} className="sm:col-span-3 rounded-full border border-white/15 bg-surface-elevated px-3 py-2 text-xs outline-none">
              <option value="preference">Preference</option>
              <option value="music">Music</option>
              <option value="language">Language</option>
              <option value="activity">Activity</option>
              <option value="style">Fashion Style</option>
            </select>
            <input value={memKey} onChange={(e) => setMemKey(e.target.value)} placeholder="Label (e.g. Favorite Artist)" className="sm:col-span-4 rounded-full border border-white/15 bg-black/5 dark:bg-white/5 px-4 py-2 text-xs outline-none" />
            <input value={memValue} onChange={(e) => setMemValue(e.target.value)} placeholder="Value" className="sm:col-span-3 rounded-full border border-white/15 bg-black/5 dark:bg-white/5 px-4 py-2 text-xs outline-none" />
            <button type="submit" disabled={!memoryConsent} className="sm:col-span-2 btn-primary inline-flex items-center justify-center gap-1 rounded-full py-2 text-xs font-semibold disabled:opacity-40">
              <Plus className="h-3.5 w-3.5" /> Add
            </button>
          </form>

          {memories.length === 0 ? (
            <p className="text-xs text-muted py-2">No personal memories stored. Nothing is remembered without your explicit approval.</p>
          ) : (
            <div className="space-y-2">
              {memories.map((m) => (
                <div key={m.id} className="flex items-center justify-between gap-3 rounded-2xl bg-black/5 dark:bg-white/5 px-4 py-2.5 text-xs">
                  <div>
                    <span className="font-bold">{m.key}:</span> {m.value}
                    <span className="ml-2 rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-muted">{m.category}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button onClick={() => toggleMemory(m.id)} className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${m.is_enabled ? "bg-emerald-500/20 text-emerald-400" : "bg-white/10 text-muted"}`}>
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

        {/* Privacy & Danger Zone */}
        <div className="glass-panel rounded-3xl p-6 space-y-3 border border-rose-500/25">
          <h2 className="font-display text-lg font-bold flex items-center gap-2 text-rose-400">
            <ShieldCheck className="h-5 w-5" /> Privacy &amp; Account Deletion
          </h2>
          <p className="text-xs text-muted">
            BuddyAI always discloses that your companion is artificial intelligence. Deleting your account permanently removes your profile, characters, outfits, playlists, and approved memories.
          </p>
          <button onClick={handleDeleteAccount} className="inline-flex items-center gap-2 rounded-full bg-rose-600/20 border border-rose-500/40 px-4 py-2 text-xs font-semibold text-rose-400 hover:bg-rose-600/30 transition">
            <Trash2 className="h-3.5 w-3.5" /> Delete My Account &amp; All Data
          </button>
        </div>
      </div>
    </AppShell>
  );
}
