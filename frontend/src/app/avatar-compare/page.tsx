"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Sparkles } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { HumanAvatarViewer, type CameraView } from "@/components/avatar3d/HumanAvatarViewer";
import { useApp } from "@/lib/app-context";
import type { ExpressionType, PoseType } from "@/lib/types";

const VIEWS: { id: CameraView; label: string }[] = [
  { id: "front", label: "Front" },
  { id: "three_quarter", label: "3/4 View" },
  { id: "side", label: "Side" },
  { id: "face", label: "Face Close-Up" },
  { id: "full", label: "Full Body" },
  { id: "back", label: "Back" },
];

export default function AvatarComparePage() {
  const { avatar, buddy } = useApp();
  const [who, setWho] = useState<"buddy" | "avatar">("buddy");
  const [view, setView] = useState<CameraView>("front");
  const [pose, setPose] = useState<PoseType>("wave");
  const [expr, setExpr] = useState<ExpressionType>("happy");
  const [speaking, setSpeaking] = useState(false);

  const base = who === "buddy" ? buddy : avatar;
  const char = { ...base, pose, expression: expr };

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <Link href="/studio" className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-foreground">
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Studio
            </Link>
            <h1 className="font-display text-3xl sm:text-4xl font-bold flex items-center gap-2">
              <Sparkles className="h-6 w-6 text-pink-300" /> Avatar Comparison
            </h1>
            <p className="text-xs sm:text-sm text-muted">
              Side-by-side live 3D comparison between the previous chibi model and BuddyAI&apos;s new stylized human avatar system.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <div className="flex rounded-full bg-white/10 p-1 text-xs font-semibold">
              <button
                onClick={() => setWho("buddy")}
                className={`rounded-full px-3.5 py-1.5 transition ${who === "buddy" ? "bg-gradient-to-r from-pink-500 to-purple-500 text-white" : "text-muted"}`}
              >
                {buddy.name} (Female)
              </button>
              <button
                onClick={() => setWho("avatar")}
                className={`rounded-full px-3.5 py-1.5 transition ${who === "avatar" ? "bg-gradient-to-r from-purple-500 to-sky-500 text-white" : "text-muted"}`}
              >
                {avatar.name} (Male)
              </button>
            </div>
          </div>
        </div>

        {/* Synchronized Angle, Pose & Expression Bar */}
        <div className="glass-panel rounded-2xl p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap gap-1.5">
            {VIEWS.map((v) => (
              <button
                key={v.id}
                onClick={() => setView(v.id)}
                className={`rounded-full px-3.5 py-1.5 font-semibold transition ${
                  view === v.id ? "bg-gradient-to-r from-pink-500 via-purple-500 to-sky-500 text-white" : "btn-ghost text-muted"
                }`}
              >
                {v.label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {(["wave", "walking", "standing", "dancing", "thinking"] as PoseType[]).map((p) => (
              <button
                key={p}
                onClick={() => setPose(p)}
                className={`rounded-full px-3 py-1 font-semibold capitalize border transition ${
                  pose === p ? "border-sky-300 bg-sky-500/20 text-white" : "border-white/10 text-muted"
                }`}
              >
                {p}
              </button>
            ))}
            <button
              onClick={() => setSpeaking((s) => !s)}
              className={`rounded-full px-3 py-1 font-semibold border transition ${
                speaking ? "border-pink-300 bg-pink-500/25 text-white" : "border-white/10 text-muted"
              }`}
            >
              {speaking ? "Stop Talk" : "Test Talk"}
            </button>
            <select
              value={expr}
              onChange={(e) => setExpr(e.target.value as ExpressionType)}
              className="rounded-full bg-white/10 border border-white/15 px-3 py-1 text-xs font-semibold outline-none"
            >
              {(["happy", "smile", "laughing", "shy", "surprised", "sad", "angry", "sleepy", "excited"] as ExpressionType[]).map((ex) => (
                <option key={ex} value={ex} className="bg-slate-900">
                  {ex}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Live Side-by-Side WebGL Comparison */}
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="glass-panel rounded-[2rem] p-4 space-y-3">
            <div className="flex items-center justify-between px-2">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted">Before</span>
                <h2 className="font-display text-xl font-bold">Previous Chibi Avatar (v4)</h2>
              </div>
              <span className="rounded-full bg-white/10 px-3 py-1 text-[10px] font-semibold text-muted">~1:2.6 Ratio</span>
            </div>
            <HumanAvatarViewer character={char} cameraView={view} isSpeaking={speaking} heightClass="h-[460px] sm:h-[520px]" engineVersion="legacy" showControls={false} />
          </div>

          <div className="glass-panel rounded-[2rem] p-4 space-y-3 border border-pink-300/35">
            <div className="flex items-center justify-between px-2">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-pink-300">Improved</span>
                <h2 className="font-display text-xl font-bold">New Bitmoji-Style 3D Human</h2>
              </div>
              <span className="rounded-full bg-gradient-to-r from-pink-500/30 to-sky-500/30 px-3 py-1 text-[10px] font-bold text-white">~1:3.65 Ratio</span>
            </div>
            <HumanAvatarViewer character={char} cameraView={view} isSpeaking={speaking} heightClass="h-[460px] sm:h-[520px]" engineVersion="bitmoji" showControls={false} />
          </div>
        </div>
      </div>
    </AppShell>
  );
}
