"use client";

import React, { useState } from "react";
import { Palette, Save, Scissors, Smile, Sparkles, User } from "lucide-react";
import {
  EYE_COLORS,
  HAIR_COLORS,
  HUMAN_GLB_PRESETS,
  MAKEUP_PRESETS,
  SKIN_TONES,
} from "@/lib/avatar-defaults";
import { useApp } from "@/lib/app-context";
import type { CharacterData, ExpressionType, HairParams, MakeupParams, PoseType } from "@/lib/types";
import { HumanAvatarViewer } from "./HumanAvatarViewer";

type Tab = "face" | "body" | "hair" | "makeup" | "pose";

export function CharacterCreatorStudio({ role }: { role: "avatar" | "buddy" }) {
  const { avatar, buddy, updateAvatar, updateBuddy, saveOutfit, showToast } = useApp();
  const character = role === "avatar" ? avatar : buddy;
  const update = role === "avatar" ? updateAvatar : updateBuddy;

  const [tab, setTab] = useState<Tab>("face");
  const [nameInput, setNameInput] = useState(character.name);

  const face = character.face_params;
  const body = character.body_params;
  const hair = character.hair_params;
  const makeup = character.makeup_params;

  const setFace = (patch: Partial<CharacterData["face_params"]>) =>
    update({ face_params: { ...face, ...patch } });
  const setBody = (patch: Partial<CharacterData["body_params"]>) =>
    update({ body_params: { ...body, ...patch } });
  const setHair = (patch: Partial<HairParams>) =>
    update({ hair_params: { ...hair, ...patch } });
  const setMakeup = (patch: Partial<MakeupParams>) =>
    update({ makeup_params: { ...makeup, ...patch } });

  const handleSaveName = () => {
    if (nameInput.trim()) {
      update({ name: nameInput.trim() });
      showToast(`Saved ${role === "avatar" ? "My Avatar" : "My Buddy"} as "${nameInput.trim()}"!`);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* 3D Interactive Stage */}
      <div className="lg:col-span-7 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-500/15 px-3 py-1 text-xs font-semibold text-violet-400">
              <Sparkles className="h-3.5 w-3.5" />
              {role === "avatar" ? "My Avatar Creator" : "My Buddy Character Creator"}
            </span>
            <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">
              {character.name}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <input
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="Character name"
              className="rounded-full border border-white/15 bg-black/5 dark:bg-white/5 px-4 py-2 text-sm outline-none focus:border-pink-500"
            />
            <button onClick={handleSaveName} className="btn-primary inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold">
              <Save className="h-4 w-4" /> Save
            </button>
          </div>
        </div>

        <HumanAvatarViewer
          character={character}
          cameraView={tab === "face" || tab === "makeup" || tab === "hair" ? "face" : "full"}
          heightClass="h-[460px] sm:h-[580px]"
          showControls
        />

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted px-1">
          <span>Custom GLTF/GLB rig pipeline ready • Real-time procedural PBR skin & fabrics</span>
          <button
            onClick={() => saveOutfit(`${character.name}'s Signature Look`, role, "custom", character.outfit_params)}
            className="font-semibold text-pink-400 hover:underline"
          >
            + Save current look to Wardrobe
          </button>
        </div>
      </div>

      {/* Studio Customization Panel */}
      <div className="lg:col-span-5 glass-panel rounded-3xl p-5 flex flex-col gap-5 max-h-[700px] overflow-y-auto">
        {/* Real Sculpted 3D Human Base Selector */}
        <div className="space-y-2">
          <SectionLabel title="Realistic 3D Human Model" />
          <div className="grid grid-cols-3 gap-1.5">
            {HUMAN_GLB_PRESETS.map((preset) => {
              const active = (character.external_glb_url || (role === "buddy" ? "/models/avaturn.glb" : "/models/brunette.glb")) === preset.url;
              return (
                <button
                  key={preset.id}
                  onClick={() => {
                    update({ external_glb_url: preset.url });
                    showToast(`Switched ${character.name} to ${preset.name}!`);
                  }}
                  title={preset.subtitle}
                  className={`rounded-xl px-2 py-2 text-[11px] font-semibold transition border ${
                    active
                      ? "border-teal-400 bg-teal-500/20 text-teal-200"
                      : "border-white/10 bg-black/5 dark:bg-white/5 text-muted hover:text-foreground"
                  }`}
                >
                  {preset.name.replace(" Realistic", "")}
                </button>
              );
            })}
          </div>
          <label className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-teal-400/45 bg-teal-500/10 px-3 py-2 text-[11px] font-semibold text-teal-300 hover:bg-teal-500/20 cursor-pointer transition">
            + Upload your own CC4 / Blender / Avaturn .glb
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

        {/* Category Tabs */}
        <div className="grid grid-cols-5 gap-1 rounded-2xl bg-black/5 dark:bg-white/5 p-1">
          {(
            [
              ["face", "Face", Smile],
              ["body", "Body", User],
              ["hair", "Hair", Scissors],
              ["makeup", "Makeup", Palette],
              ["pose", "Pose", Sparkles],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`flex flex-col items-center gap-1 rounded-xl py-2 text-[11px] font-semibold transition ${
                tab === id
                  ? "bg-gradient-to-br from-pink-500 to-violet-600 text-white shadow-md"
                  : "text-muted hover:text-foreground"
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </div>

        {/* FACE */}
        {tab === "face" && (
          <div className="space-y-4">
            <SectionLabel title="Skin Tone & Undertone" />
            <div className="flex flex-wrap gap-2">
              {SKIN_TONES.map((hex) => (
                <button
                  key={hex}
                  onClick={() => setFace({ skinTone: hex })}
                  className={`h-8 w-8 rounded-full border-2 transition ${face.skinTone === hex ? "scale-110 border-pink-500 ring-2 ring-pink-500/40" : "border-white/20"}`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(["warm", "golden", "neutral", "cool", "olive", "deep"] as const).map((u) => (
                <Chip key={u} active={face.undertone === u} onClick={() => setFace({ undertone: u })}>
                  {u}
                </Chip>
              ))}
            </div>

            <SectionLabel title="Face Shape" />
            <div className="flex flex-wrap gap-1.5">
              {(["oval", "heart", "round", "square", "diamond"] as const).map((s) => (
                <Chip key={s} active={face.faceShape === s} onClick={() => setFace({ faceShape: s })}>
                  {s}
                </Chip>
              ))}
            </div>

            <SectionLabel title="Eyes & Eyebrows" />
            <div className="flex flex-wrap gap-2">
              {EYE_COLORS.map((hex) => (
                <button
                  key={hex}
                  onClick={() => setFace({ eyeColor: hex })}
                  className={`h-7 w-7 rounded-full border-2 ${face.eyeColor === hex ? "scale-110 border-pink-500" : "border-white/20"}`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(["almond", "round", "hooded", "upturned"] as const).map((s) => (
                <Chip key={s} active={face.eyeShape === s} onClick={() => setFace({ eyeShape: s })}>
                  {s}
                </Chip>
              ))}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(["soft", "arched", "straight", "bold"] as const).map((s) => (
                <Chip key={s} active={face.eyebrowStyle === s} onClick={() => setFace({ eyebrowStyle: s })}>
                  {s} brows
                </Chip>
              ))}
            </div>

            <SliderControl label="Eye Size" value={face.eyeSize} onChange={(v) => setFace({ eyeSize: v })} />
            <SliderControl label="Nose Size" value={face.noseSize} onChange={(v) => setFace({ noseSize: v })} />
            <SliderControl label="Lip Fullness" value={face.lipFullness} onChange={(v) => setFace({ lipFullness: v })} />
            <SliderControl label="Jawline" value={face.jawline} onChange={(v) => setFace({ jawline: v })} />
            <SliderControl label="Cheeks" value={face.cheeks} onChange={(v) => setFace({ cheeks: v })} />
            <SliderControl label="Chin" value={face.chin} onChange={(v) => setFace({ chin: v })} />
            <SliderControl label="Skin Texture" value={face.skinTexture} onChange={(v) => setFace({ skinTexture: v })} />
            <SliderControl label="Freckles" value={face.freckles} onChange={(v) => setFace({ freckles: v })} />

            <label className="flex items-center justify-between rounded-2xl bg-black/5 dark:bg-white/5 px-4 py-2.5 text-sm cursor-pointer">
              <span>Signature Beauty Mark</span>
              <input
                type="checkbox"
                checked={face.beautyMark}
                onChange={(e) => setFace({ beautyMark: e.target.checked })}
                className="accent-pink-500 h-4 w-4"
              />
            </label>
          </div>
        )}

        {/* BODY */}
        {tab === "body" && (
          <div className="space-y-4">
            <SectionLabel title="Diverse Body Silhouette" />
            <div className="grid grid-cols-3 gap-2">
              {(["petite", "slim", "balanced", "athletic", "curvy", "broad"] as const).map((b) => (
                <Chip key={b} active={body.build === b} onClick={() => setBody({ build: b })}>
                  {b}
                </Chip>
              ))}
            </div>
            <SliderControl label="Height" min={0.86} max={1.14} value={body.height} onChange={(v) => setBody({ height: v })} />
            <SliderControl label="Shoulder Width" value={body.shoulderWidth} onChange={(v) => setBody({ shoulderWidth: v })} />
            <SliderControl label="Waist Proportion" value={body.waistWidth} onChange={(v) => setBody({ waistWidth: v })} />
            <SliderControl label="Hip Proportion" value={body.hipWidth} onChange={(v) => setBody({ hipWidth: v })} />
          </div>
        )}

        {/* HAIR */}
        {tab === "hair" && (
          <div className="space-y-4">
            <SectionLabel title="Hairstyle" />
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  ["side_swept_ombre", "Side-Swept Ombre ✨"],
                  ["straight_long", "Straight Long"],
                  ["wavy_long", "Wavy Long"],
                  ["curly_voluminous", "Curly Volume"],
                  ["coily_crown", "Coily & Textured"],
                  ["bob_short", "Chic Short Bob"],
                  ["pixie_short", "Pixie Cut"],
                  ["layered", "Layered Flow"],
                  ["ponytail", "Sleek Ponytail"],
                  ["bun_sleek", "Sculpted Bun"],
                  ["braids", "Twin Braids"],
                  ["bangs_medium", "Bangs & Fringes"],
                ] as const
              ).map(([id, label]) => (
                <Chip key={id} active={hair.style === id} onClick={() => setHair({ style: id })}>
                  {label}
                </Chip>
              ))}
            </div>

            <SectionLabel title="Base Hair Color" />
            <div className="flex flex-wrap gap-2">
              {HAIR_COLORS.map((hex) => (
                <button
                  key={hex}
                  onClick={() => setHair({ color: hex })}
                  className={`h-7 w-7 rounded-full border-2 ${hair.color === hex ? "scale-110 border-pink-500" : "border-white/20"}`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>

            <SectionLabel title="Highlights / Ombre Tips" />
            <div className="flex flex-wrap gap-2">
              {["#4f9f9d", "#a855f7", "#ec4899", "#f59e0b", "#06b6d4", "#d97706", "#e2e8f0"].map((hex) => (
                <button
                  key={hex}
                  onClick={() => setHair({ highlightColor: hex })}
                  className={`h-7 w-7 rounded-full border-2 ${hair.highlightColor === hex ? "scale-110 border-pink-500" : "border-white/20"}`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
            <SliderControl label="Highlight Blend" value={hair.highlightStrength} onChange={(v) => setHair({ highlightStrength: v })} />

            <SectionLabel title="Hair Accessory" />
            <div className="flex flex-wrap gap-1.5">
              {(["none", "hairband", "clips", "scrunchie", "tiara"] as const).map((a) => (
                <Chip key={a} active={hair.accessory === a} onClick={() => setHair({ accessory: a })}>
                  {a}
                </Chip>
              ))}
            </div>
          </div>
        )}

        {/* MAKEUP */}
        {tab === "makeup" && (
          <div className="space-y-4">
            <SectionLabel title="Makeup Presets" />
            <div className="grid grid-cols-4 gap-2">
              {(["none", "natural", "glam", "artistic"] as const).map((p) => (
                <Chip
                  key={p}
                  active={makeup.preset === p}
                  onClick={() => setMakeup({ preset: p, ...MAKEUP_PRESETS[p] })}
                >
                  {p}
                </Chip>
              ))}
            </div>
            <SliderControl label="Foundation" value={makeup.foundation} onChange={(v) => setMakeup({ foundation: v })} />
            <SliderControl label="Blush" value={makeup.blush} onChange={(v) => setMakeup({ blush: v })} />
            <SliderControl label="Highlighter" value={makeup.highlighter} onChange={(v) => setMakeup({ highlighter: v })} />
            <SliderControl label="Contour" value={makeup.contour} onChange={(v) => setMakeup({ contour: v })} />
            <SliderControl label="Eyeshadow" value={makeup.eyeshadow} onChange={(v) => setMakeup({ eyeshadow: v })} />
            <div className="flex gap-2">
              {["#d6a493", "#ec4899", "#a855f7", "#06b6d4", "#f59e0b", "#4c1d95"].map((hex) => (
                <button
                  key={hex}
                  onClick={() => setMakeup({ eyeshadowColor: hex })}
                  className={`h-6 w-6 rounded-full border-2 ${makeup.eyeshadowColor === hex ? "border-white scale-110" : "border-white/20"}`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
            <SliderControl label="Eyeliner" value={makeup.eyeliner} onChange={(v) => setMakeup({ eyeliner: v })} />
            <SliderControl label="Mascara" value={makeup.mascara} onChange={(v) => setMakeup({ mascara: v })} />
            <SectionLabel title="Lipstick & Lip Gloss" />
            <div className="flex gap-2">
              {["#c4747e", "#b94a5e", "#9f1239", "#db2777", "#7c2d12", "#d97706"].map((hex) => (
                <button
                  key={hex}
                  onClick={() => setMakeup({ lipstickColor: hex })}
                  className={`h-6 w-6 rounded-full border-2 ${makeup.lipstickColor === hex ? "border-white scale-110" : "border-white/20"}`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
            <SliderControl label="Lipstick Intensity" value={makeup.lipstickOpacity} onChange={(v) => setMakeup({ lipstickOpacity: v })} />
            <SliderControl label="Lip Gloss Shine" value={makeup.lipGloss} onChange={(v) => setMakeup({ lipGloss: v })} />
          </div>
        )}

        {/* POSE & EXPRESSION */}
        {tab === "pose" && (
          <div className="space-y-4">
            <SectionLabel title="Pose" />
            <div className="grid grid-cols-3 gap-2">
              {(["relaxed", "wave", "confident", "thinking", "cheer", "runway"] as PoseType[]).map((p) => (
                <Chip key={p} active={character.pose === p} onClick={() => update({ pose: p })}>
                  {p}
                </Chip>
              ))}
            </div>

            <SectionLabel title="Facial Expression" />
            <div className="grid grid-cols-3 gap-2">
              {(["smile", "happy", "excited", "playful", "caring", "calm", "surprised"] as ExpressionType[]).map((ex) => (
                <Chip key={ex} active={character.expression === ex} onClick={() => update({ expression: ex })}>
                  {ex}
                </Chip>
              ))}
            </div>

            <SectionLabel title="Photorealistic 3D Model (.GLB / .GLTF)" />
            <p className="text-[11px] text-muted leading-relaxed">
              Want exact Character Creator 4 / MetaHuman / Blender photorealism? Upload an exported <code>.glb</code> human rig
              below (with ARKit/CC4 blendshapes for live lip-sync &amp; blinking!) or paste a hosted URL.
            </p>
            <label className="flex items-center justify-center gap-2 rounded-2xl border border-dashed border-teal-400/50 bg-teal-500/10 px-4 py-3 text-xs font-semibold text-teal-300 hover:bg-teal-500/20 cursor-pointer transition">
              Upload local .glb / .gltf Character Rig
              <input
                type="file"
                accept=".glb,.gltf,model/gltf-binary,model/gltf+json"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const objUrl = URL.createObjectURL(file);
                  update({ external_glb_url: objUrl });
                  showToast(`Loaded "${file.name}" into 3D viewport!`);
                }}
              />
            </label>
            <div className="flex gap-2">
              <input
                value={character.external_glb_url || ""}
                onChange={(e) => update({ external_glb_url: e.target.value })}
                placeholder="https://.../cc4-character.glb"
                className="flex-1 rounded-xl border border-white/15 bg-black/5 dark:bg-white/5 px-3 py-2 text-xs outline-none focus:border-teal-400"
              />
              {character.external_glb_url && (
                <button
                  onClick={() => update({ external_glb_url: "" })}
                  className="rounded-xl bg-white/10 px-3 py-2 text-xs font-semibold text-muted hover:text-foreground"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function SectionLabel({ title }: { title: string }) {
  return <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-muted">{title}</h3>;
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`rounded-full px-3 py-1.5 text-xs font-medium capitalize transition ${
        active
          ? "bg-gradient-to-r from-pink-500 to-violet-600 text-white shadow-sm"
          : "bg-black/5 dark:bg-white/5 text-muted hover:text-foreground hover:bg-black/10 dark:hover:bg-white/10"
      }`}
    >
      {children}
    </button>
  );
}

function SliderControl({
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
    <div className="space-y-1">
      <div className="flex justify-between text-xs">
        <span className="font-medium">{label}</span>
        <span className="text-muted tabular-nums">{Math.round(((value - min) / (max - min)) * 100)}%</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={0.01}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full accent-pink-500 h-1.5 cursor-pointer"
      />
    </div>
  );
}
