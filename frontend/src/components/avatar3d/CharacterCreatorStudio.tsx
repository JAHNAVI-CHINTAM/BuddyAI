"use client";

import React, { useState } from "react";
import {
  Eye,
  Glasses,
  Palette,
  RotateCcw,
  Save,
  Scissors,
  Shirt,
  Shuffle,
  Smile,
  Sparkles,
  Upload,
  User,
} from "lucide-react";
import { HUMAN_GLB_PRESETS, REFERENCE_LOOK_TWEAKS } from "@/lib/avatar-defaults";
import { useApp } from "@/lib/app-context";
import type { CharacterData, ExpressionType, PoseType } from "@/lib/types";
import { HumanAvatarViewer } from "./HumanAvatarViewer";

type SnapTab = "model" | "skin" | "face" | "eyes" | "hair" | "body" | "outfit" | "gear" | "pose";

const SKIN_SWATCHES = [
  { label: "Original", hex: null },
  { label: "Porcelain", hex: "#fae7dc" },
  { label: "Fair", hex: "#f2d6c3" },
  { label: "Warm", hex: "#e6bfa0" },
  { label: "Golden", hex: "#d4a373" },
  { label: "Tan", hex: "#c08558" },
  { label: "Caramel", hex: "#9f6443" },
  { label: "Bronze", hex: "#7f4a2d" },
  { label: "Deep", hex: "#5a321d" },
];

const EYE_SWATCHES = [
  { label: "Original", hex: null },
  { label: "Espresso", hex: "#3d2314" },
  { label: "Hazel", hex: "#8b6914" },
  { label: "Amber", hex: "#b45309" },
  { label: "Emerald", hex: "#15803d" },
  { label: "Ocean", hex: "#2563eb" },
  { label: "Violet", hex: "#7c3aed" },
  { label: "Ice Grey", hex: "#94a3b8" },
];

const HAIR_SWATCHES = [
  { label: "Original", hex: null },
  { label: "Jet Black", hex: "#141212" },
  { label: "Espresso", hex: "#3b2314" },
  { label: "Chestnut", hex: "#6f4e37" },
  { label: "Honey", hex: "#c29b61" },
  { label: "Ash Blonde", hex: "#c4bfb2" },
  { label: "Platinum", hex: "#e5e7eb" },
  { label: "Teal", hex: "#2c8c89" },
  { label: "Rose Pink", hex: "#db2777" },
  { label: "Lavender", hex: "#9333ea" },
  { label: "Copper", hex: "#b45309" },
  { label: "Burgundy", hex: "#7f1d1d" },
];

const CLOTH_SWATCHES = [
  "#18181b", "#f8fafc", "#ec4899", "#9d174d", "#6d28d9", "#312e81",
  "#2563eb", "#0f766e", "#10b981", "#f59e0b", "#b45309", "#64748b",
];

const TABS: { id: SnapTab; label: string; icon: React.ComponentType<{ className?: string }>; zoom: "face" | "full" }[] = [
  { id: "model", label: "Avatar", icon: Sparkles, zoom: "face" },
  { id: "skin", label: "Skin", icon: Palette, zoom: "face" },
  { id: "face", label: "Face", icon: Smile, zoom: "face" },
  { id: "eyes", label: "Eyes", icon: Eye, zoom: "face" },
  { id: "hair", label: "Hair", icon: Scissors, zoom: "face" },
  { id: "body", label: "Body", icon: User, zoom: "full" },
  { id: "outfit", label: "Style", icon: Shirt, zoom: "full" },
  { id: "gear", label: "Extras", icon: Glasses, zoom: "face" },
  { id: "pose", label: "Pose", icon: Sparkles, zoom: "full" },
];

export function CharacterCreatorStudio({ role }: { role: "avatar" | "buddy" }) {
  const { avatar, buddy, updateAvatar, updateBuddy, saveOutfit, saveAppearance, showToast } = useApp();
  const character = role === "avatar" ? avatar : buddy;
  const update = role === "avatar" ? updateAvatar : updateBuddy;

  const [tab, setTab] = useState<SnapTab>("face");
  const [nameInput, setNameInput] = useState(character.name);

  const tw = character.studio_tweaks || {};
  const setTw = (patch: NonNullable<CharacterData["studio_tweaks"]>) => {
    update({ studio_tweaks: { ...tw, ...patch } });
  };

  const activeZoom = TABS.find((t) => t.id === tab)?.zoom || "face";

  const randomizeLook = () => {
    const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];
    const hTint = pick(HAIR_SWATCHES.filter((x) => x.hex)).hex;
    const eTint = pick(EYE_SWATCHES.filter((x) => x.hex)).hex;
    setTw({
      hairTint: hTint,
      eyeTint: eTint,
      skinGlow: +(0.3 + Math.random() * 0.5).toFixed(2),
      hairShine: +(0.35 + Math.random() * 0.55).toFixed(2),
      glassesStyle: pick(["none", "clear", "shades", "gold", "rose"] as const),
      headphones: Math.random() < 0.35,
      headband: Math.random() < 0.25,
      tiara: Math.random() < 0.15,
      smileAmount: +(0.25 + Math.random() * 0.65).toFixed(2),
    });
    update({
      outfit_params: {
        ...character.outfit_params,
        topColor: pick(CLOTH_SWATCHES),
        bottomColor: pick(CLOTH_SWATCHES),
        footwearColor: pick(CLOTH_SWATCHES),
      },
      pose: pick(["relaxed", "wave", "confident", "thinking", "cheer"] as PoseType[]),
      expression: pick(["smile", "happy", "excited", "playful", "caring"] as ExpressionType[]),
    });
    showToast(`Randomized ${character.name}'s style!`);
  };

  const resetAll = () => {
    update({
      pose: "relaxed",
      expression: "smile",
      body_params: { ...character.body_params, height: 1.0, shoulderWidth: 0.5 },
      studio_tweaks: {
        skinTint: null,
        skinGlow: 0.45,
        eyeTint: null,
        eyeGaze: "center",
        hairTint: null,
        hairShine: 0.5,
        eyelashDark: 0.75,
        teethBright: 0.85,
        faceWidth: 1.0,
        cheekPuff: 0,
        jawForward: 0,
        browLift: 0,
        browDown: 0,
        eyeWide: 0,
        eyeSquint: 0,
        lipPout: 0,
        noseSneer: 0,
        smileAmount: 0.45,
        bodyWidth: 1.0,
        glassesStyle: "none",
        headphones: false,
        headband: false,
        tiara: false,
      },
    });
    showToast("Reset to original human look.");
  };

  return (
    <div className="grid gap-5 lg:grid-cols-12 items-start">
      {/* Left: Live Snapchat-style 3D Mirror */}
      <div className="lg:col-span-6 space-y-3 lg:sticky lg:top-24">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <input
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              className="rounded-full border border-white/15 bg-black/10 dark:bg-white/5 px-4 py-1.5 font-display text-lg font-bold outline-none focus:border-pink-500 w-40"
            />
            <button
              onClick={() => {
                if (nameInput.trim()) {
                  update({ name: nameInput.trim() });
                  showToast(`Saved name "${nameInput.trim()}"`);
                }
              }}
              className="btn-primary inline-flex items-center gap-1 rounded-full px-3.5 py-2 text-xs font-semibold"
            >
              <Save className="h-3.5 w-3.5" /> Save
            </button>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => {
                update({
                  external_glb_url: "/models/avaturn.glb",
                  expression: "calm",
                  pose: "relaxed",
                  studio_tweaks: { ...REFERENCE_LOOK_TWEAKS },
                });
                showToast("Applied Ash-Silver & Teal Korean Natural Look!");
              }}
              title="Apply reference look preset"
              className="rounded-full bg-teal-500/20 border border-teal-400/40 px-3 py-1.5 text-xs font-semibold text-teal-300 hover:bg-teal-500/30 transition"
            >
              ✨ Reference Look
            </button>
            <button
              onClick={randomizeLook}
              title="Surprise Me!"
              className="glass-panel inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold hover:bg-white/10"
            >
              <Shuffle className="h-3.5 w-3.5 text-pink-400" /> Surprise
            </button>
            <button
              onClick={resetAll}
              title="Reset to original"
              className="glass-panel inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold text-muted hover:text-foreground"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          </div>
        </div>

        <HumanAvatarViewer
          character={character}
          cameraView={activeZoom}
          heightClass="h-[420px] sm:h-[540px]"
          showControls
        />

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted px-1">
          <span>Every option updates the 3D human live ✨</span>
          <div className="flex items-center gap-3">
            <button
              onClick={() => saveAppearance(role, `${character.name} Look #${Math.floor(Math.random() * 900 + 100)}`)}
              className="font-semibold text-teal-300 hover:underline"
            >
              + Save Appearance
            </button>
            <button
              onClick={() => saveOutfit(`${character.name}'s Look`, role, "custom", character.outfit_params)}
              className="font-semibold text-violet-300 hover:underline"
            >
              + Save Outfit
            </button>
          </div>
        </div>
      </div>

      {/* Right: Snapchat Bitmoji-Style Visual Picker Drawer */}
      <div className="lg:col-span-6 glass-panel rounded-[2rem] overflow-hidden flex flex-col max-h-[700px]">
        {/* Horizontal Icon Pill Bar (just like Snapchat Bitmoji!) */}
        <div className="flex gap-1 overflow-x-auto border-b border-white/10 p-2.5 bg-black/10 dark:bg-white/5">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`shrink-0 flex flex-col items-center gap-1 rounded-2xl px-3.5 py-2 text-[11px] font-semibold transition ${
                tab === id
                  ? "bg-gradient-to-br from-pink-500 to-violet-600 text-white shadow-md"
                  : "text-muted hover:text-foreground hover:bg-white/5"
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </div>

        {/* Active Control Grid */}
        <div className="p-5 space-y-5 overflow-y-auto">
          {/* AVATAR MODEL */}
          {tab === "model" && (
            <div className="space-y-4">
              <Title text="Pick Your 3D Human" />
              <div className="grid gap-2.5 sm:grid-cols-3">
                {HUMAN_GLB_PRESETS.map((p) => {
                  const active = (character.external_glb_url || (role === "avatar" ? "/models/avaturn.glb" : "/models/brunette.glb")) === p.url;
                  return (
                    <button
                      key={p.id}
                      onClick={() => {
                        update({ external_glb_url: p.url });
                        showToast(`Loaded ${p.name}!`);
                      }}
                      className={`rounded-2xl border p-4 text-left transition ${
                        active ? "border-pink-500 bg-pink-500/15" : "border-white/10 bg-black/5 dark:bg-white/5 hover:border-white/25"
                      }`}
                    >
                      <div className="text-sm font-bold">{p.name}</div>
                      <div className="text-[11px] text-muted mt-1 leading-snug">{p.subtitle}</div>
                    </button>
                  );
                })}
              </div>

              <label className="flex items-center justify-center gap-2 rounded-2xl border border-dashed border-teal-400/50 bg-teal-500/10 p-4 text-xs font-semibold text-teal-300 hover:bg-teal-500/20 cursor-pointer transition">
                <Upload className="h-4 w-4" /> Upload your own CC4 / Blender / Avaturn .glb
                <input
                  type="file"
                  accept=".glb,.gltf,model/gltf-binary,model/gltf+json"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    update({ external_glb_url: URL.createObjectURL(file) });
                    showToast(`Loaded "${file.name}"!`);
                  }}
                />
              </label>
            </div>
          )}

          {/* SKIN TONE & GLOW */}
          {tab === "skin" && (
            <div className="space-y-5">
              <Title text="Skin Tone" />
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
                {SKIN_SWATCHES.map((s) => (
                  <button
                    key={s.label}
                    onClick={() => setTw({ skinTint: s.hex })}
                    className={`rounded-2xl p-2 border transition flex flex-col items-center gap-1.5 ${
                      (tw.skinTint ?? null) === s.hex ? "border-pink-500 bg-pink-500/15" : "border-white/10 bg-black/5 dark:bg-white/5"
                    }`}
                  >
                    <span
                      className="h-10 w-10 rounded-full border border-white/25 shadow-inner"
                      style={{ background: s.hex || "linear-gradient(135deg,#e5c1a8,#9b6b4c)" }}
                    />
                    <span className="text-[11px] font-semibold">{s.label}</span>
                  </button>
                ))}
              </div>
              <LiveSlider label="Dewy Skin Glow" value={tw.skinGlow ?? 0.6} onChange={(v) => setTw({ skinGlow: v })} />
              <LiveSlider label="Soft Rosy Cheek Warmth" value={tw.skinWarmth ?? 0.28} onChange={(v) => setTw({ skinWarmth: v })} />
              <LiveSlider label="Eyelash Darkness" value={tw.eyelashDark ?? 0.88} onChange={(v) => setTw({ eyelashDark: v })} />
              <LiveSlider label="Teeth Brightness (smile to see)" value={tw.teethBright ?? 0.9} onChange={(v) => setTw({ teethBright: v })} />
            </div>
          )}

          {/* FACE SCULPT (100% REAL ARKit MORPHS + BONE SCALE!) */}
          {tab === "face" && (
            <div className="space-y-4">
              <Title text="Live Face & Expression Shaping" />
              <LiveSlider label="Face Width (Slim ↔ Full)" min={0.88} max={1.14} value={tw.faceWidth ?? 1.0} onChange={(v) => setTw({ faceWidth: v })} />
              <LiveSlider label="Smile Amount" value={tw.smileAmount ?? 0.45} onChange={(v) => setTw({ smileAmount: v })} />
              <LiveSlider label="Cheek Fullness" value={tw.cheekPuff ?? 0} onChange={(v) => setTw({ cheekPuff: v })} />
              <LiveSlider label="Jaw / Chin Forward" value={tw.jawForward ?? 0} onChange={(v) => setTw({ jawForward: v })} />
              <LiveSlider label="Eyebrow Lift / Arch" value={tw.browLift ?? 0} onChange={(v) => setTw({ browLift: v })} />
              <LiveSlider label="Eyebrow Fierce / Down" value={tw.browDown ?? 0} onChange={(v) => setTw({ browDown: v })} />
              <LiveSlider label="Lip Pout / Fullness" value={tw.lipPout ?? 0} onChange={(v) => setTw({ lipPout: v })} />
              <LiveSlider label="Nose Scrunch" value={tw.noseSneer ?? 0} onChange={(v) => setTw({ noseSneer: v })} />
            </div>
          )}

          {/* EYES */}
          {tab === "eyes" && (
            <div className="space-y-5">
              <Title text="Eye Color" />
              <div className="grid grid-cols-4 gap-2.5">
                {EYE_SWATCHES.map((s) => (
                  <button
                    key={s.label}
                    onClick={() => setTw({ eyeTint: s.hex })}
                    className={`rounded-2xl p-2 border transition flex flex-col items-center gap-1.5 ${
                      (tw.eyeTint ?? null) === s.hex ? "border-pink-500 bg-pink-500/15" : "border-white/10 bg-black/5 dark:bg-white/5"
                    }`}
                  >
                    <span
                      className="h-9 w-9 rounded-full border-2 border-white/30"
                      style={{ background: s.hex || "radial-gradient(circle,#111 25%,#6b4423 65%,#e2e8f0 100%)" }}
                    />
                    <span className="text-[11px] font-semibold">{s.label}</span>
                  </button>
                ))}
              </div>

              <Title text="Eye Gaze" />
              <div className="grid grid-cols-4 gap-2">
                {(["center", "left", "right", "up"] as const).map((g) => (
                  <Pill key={g} active={(tw.eyeGaze || "center") === g} onClick={() => setTw({ eyeGaze: g })}>
                    {g}
                  </Pill>
                ))}
              </div>

              <LiveSlider label="Eye Wide Open" value={tw.eyeWide ?? 0} onChange={(v) => setTw({ eyeWide: v })} />
              <LiveSlider label="Soft Eye Squint" value={tw.eyeSquint ?? 0} onChange={(v) => setTw({ eyeSquint: v })} />
            </div>
          )}

          {/* HAIR (Live Root + Ombre Tips Shader!) */}
          {tab === "hair" && (
            <div className="space-y-5">
              <Title text="Crown / Root Hair Color" />
              <div className="grid grid-cols-4 gap-2.5">
                {HAIR_SWATCHES.map((s) => (
                  <button
                    key={s.label}
                    onClick={() => setTw({ hairTint: s.hex })}
                    className={`rounded-2xl p-2 border transition flex flex-col items-center gap-1.5 ${
                      (tw.hairTint ?? null) === s.hex ? "border-pink-500 bg-pink-500/15" : "border-white/10 bg-black/5 dark:bg-white/5"
                    }`}
                  >
                    <span
                      className="h-9 w-9 rounded-full border border-white/25"
                      style={{ background: s.hex || "linear-gradient(135deg,#ccc8bc,#4a9e9b)" }}
                    />
                    <span className="text-[11px] font-semibold text-center leading-tight">{s.label}</span>
                  </button>
                ))}
              </div>

              <Title text="Ombre Tip Color (Lower Waves)" />
              <div className="flex flex-wrap gap-2">
                {[
                  { label: "Muted Teal", hex: "#4a9e9b" },
                  { label: "Seafoam", hex: "#68b5ad" },
                  { label: "Ice Blue", hex: "#60a5fa" },
                  { label: "Lavender", hex: "#a78bfa" },
                  { label: "Rose Pink", hex: "#f472b6" },
                  { label: "Honey Gold", hex: "#d4a373" },
                  { label: "Ash Silver", hex: "#cbd5e1" },
                  { label: "None (Solid)", hex: null },
                ].map((t) => (
                  <Pill
                    key={t.label}
                    active={(tw.hairTipTint ?? null) === t.hex}
                    onClick={() => setTw({ hairTipTint: t.hex, hairOmbreStrength: t.hex ? Math.max(0.75, tw.hairOmbreStrength ?? 0.92) : 0 })}
                  >
                    {t.label}
                  </Pill>
                ))}
              </div>

              <LiveSlider label="Ombre Transition Strength" value={tw.hairOmbreStrength ?? 0.92} onChange={(v) => setTw({ hairOmbreStrength: v })} />
              <LiveSlider label="Hair Gloss / Shine" value={tw.hairShine ?? 0.62} onChange={(v) => setTw({ hairShine: v })} />
            </div>
          )}

          {/* BODY */}
          {tab === "body" && (
            <div className="space-y-5">
              <Title text="Body Proportions" />
              <LiveSlider
                label="Height"
                min={0.86}
                max={1.14}
                value={character.body_params.height}
                onChange={(v) => update({ body_params: { ...character.body_params, height: v } })}
              />
              <LiveSlider
                label="Body Build (Slim ↔ Curvy/Full)"
                min={0.86}
                max={1.18}
                value={tw.bodyWidth ?? 1.0}
                onChange={(v) => setTw({ bodyWidth: v })}
              />
              <LiveSlider
                label="Shoulder Frame"
                min={0.15}
                max={0.95}
                value={character.body_params.shoulderWidth}
                onChange={(v) => update({ body_params: { ...character.body_params, shoulderWidth: v } })}
              />
            </div>
          )}

          {/* OUTFIT COLORS */}
          {tab === "outfit" && (
            <div className="space-y-5">
              <Title text="Top / Outfit Color" />
              <div className="flex flex-wrap gap-2">
                {CLOTH_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    onClick={() => update({ outfit_params: { ...character.outfit_params, topColor: hex, dressColor: hex, indianColor: hex } })}
                    className={`h-9 w-9 rounded-full border-2 transition ${character.outfit_params.topColor === hex ? "scale-110 border-pink-400 ring-2 ring-pink-400/40" : "border-white/20"}`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>

              <Title text="Bottoms Color" />
              <div className="flex flex-wrap gap-2">
                {CLOTH_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    onClick={() => update({ outfit_params: { ...character.outfit_params, bottomColor: hex } })}
                    className={`h-9 w-9 rounded-full border-2 transition ${character.outfit_params.bottomColor === hex ? "scale-110 border-violet-400 ring-2 ring-violet-400/40" : "border-white/20"}`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>

              <Title text="Shoes Color" />
              <div className="flex flex-wrap gap-2">
                {CLOTH_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    onClick={() => update({ outfit_params: { ...character.outfit_params, footwearColor: hex } })}
                    className={`h-9 w-9 rounded-full border-2 transition ${character.outfit_params.footwearColor === hex ? "scale-110 border-amber-400 ring-2 ring-amber-400/40" : "border-white/20"}`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>
          )}

          {/* REAL 3D ACCESSORIES */}
          {tab === "gear" && (
            <div className="space-y-5">
              <Title text="Eyewear" />
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                {([["none", "None"], ["clear", "Specs"], ["shades", "Shades"], ["gold", "Gold"], ["rose", "Rose Y2K"]] as const).map(([id, lbl]) => (
                  <Pill key={id} active={(tw.glassesStyle || "none") === id} onClick={() => setTw({ glassesStyle: id })}>
                    {lbl}
                  </Pill>
                ))}
              </div>

              <Title text="Headwear & Audio" />
              <div className="grid sm:grid-cols-3 gap-2.5">
                <ToggleCard
                  label="🎧 Studio Headphones"
                  active={Boolean(tw.headphones)}
                  onClick={() => setTw({ headphones: !tw.headphones })}
                />
                <ToggleCard
                  label="🎀 Satin Headband"
                  active={Boolean(tw.headband)}
                  onClick={() => setTw({ headband: !tw.headband })}
                />
                <ToggleCard
                  label="👑 Royal Tiara"
                  active={Boolean(tw.tiara)}
                  onClick={() => setTw({ tiara: !tw.tiara })}
                />
              </div>
            </div>
          )}

          {/* POSE & EXPRESSION */}
          {tab === "pose" && (
            <div className="space-y-5">
              <Title text="Mood Expression" />
              <div className="grid grid-cols-3 gap-2">
                {(["smile", "happy", "excited", "playful", "caring", "calm", "surprised"] as ExpressionType[]).map((ex) => (
                  <Pill key={ex} active={character.expression === ex} onClick={() => update({ expression: ex })}>
                    {ex}
                  </Pill>
                ))}
              </div>

              <Title text="Body Pose" />
              <div className="grid grid-cols-3 gap-2">
                {(["relaxed", "wave", "confident", "thinking", "cheer"] as PoseType[]).map((p) => (
                  <Pill key={p} active={character.pose === p} onClick={() => update({ pose: p })}>
                    {p}
                  </Pill>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Title({ text }: { text: string }) {
  return <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-muted">{text}</h3>;
}

function Pill({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`rounded-full px-3 py-2 text-xs font-semibold capitalize transition ${
        active ? "bg-gradient-to-r from-pink-500 to-violet-600 text-white shadow-sm" : "bg-black/5 dark:bg-white/5 text-muted hover:text-foreground"
      }`}
    >
      {children}
    </button>
  );
}

function ToggleCard({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`rounded-2xl border px-3 py-3 text-xs font-semibold transition ${
        active ? "border-pink-500 bg-pink-500/15 text-pink-200" : "border-white/10 bg-black/5 dark:bg-white/5 text-muted hover:text-foreground"
      }`}
    >
      {label}
    </button>
  );
}

function LiveSlider({
  label,
  value,
  onChange,
  min = 0,
  max = 1,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between text-xs">
        <span className="font-semibold">{label}</span>
        <span className="text-muted tabular-nums">{Math.round(((value - min) / (max - min)) * 100)}%</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={0.01}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full accent-pink-500 h-2 cursor-pointer"
      />
    </div>
  );
}
