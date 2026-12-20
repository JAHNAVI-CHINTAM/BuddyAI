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
  User,
} from "lucide-react";
import {
  BUDDY_BOY_TWEAKS,
  EYE_COLORS,
  HAIR_COLORS,
  NOVA_GIRL_TWEAKS,
  SKIN_TONES,
  STYLIZED_PRESETS,
} from "@/lib/avatar-defaults";
import { useApp } from "@/lib/app-context";
import type { CharacterData, ExpressionType, HairParams, PoseType } from "@/lib/types";
import { HumanAvatarViewer } from "./HumanAvatarViewer";

type StudioTab = "base" | "face" | "hair" | "body" | "outfit" | "accessories" | "mood";

const TABS: { id: StudioTab; label: string; icon: React.ComponentType<{ className?: string }>; zoom: "face" | "full" }[] = [
  { id: "base", label: "Style", icon: Sparkles, zoom: "full" },
  { id: "face", label: "Face", icon: Smile, zoom: "face" },
  { id: "hair", label: "Hair", icon: Scissors, zoom: "face" },
  { id: "body", label: "Body", icon: User, zoom: "full" },
  { id: "outfit", label: "Outfits", icon: Shirt, zoom: "full" },
  { id: "accessories", label: "Extras", icon: Glasses, zoom: "face" },
  { id: "mood", label: "Pose", icon: Eye, zoom: "full" },
];

const HAIR_STYLES: { id: HairParams["style"]; label: string }[] = [
  { id: "female_long_wave", label: "Long Wave" },
  { id: "male_textured", label: "Street Sweep" },
  { id: "ponytail", label: "Ponytail" },
  { id: "braids", label: "Twin Braids" },
  { id: "bun_sleek", label: "Top Bun" },
  { id: "bob_short", label: "Glossy Bob" },
  { id: "curly_voluminous", label: "Curly Cloud" },
  { id: "coily_crown", label: "Coily Crown" },
  { id: "pixie_short", label: "Short Crop" },
  { id: "wavy_long", label: "Soft Waves" },
  { id: "straight_long", label: "Silky Straight" },
];

const CLOTH_SWATCHES = [
  "#9d6bf2", "#f9a8d4", "#67e8f9", "#1e1b4b", "#be185d", "#fbbf24",
  "#ffffff", "#333344", "#5c7cb8", "#10b981", "#f43f5e", "#38bdf8",
];

const EXPRESSIONS: { id: ExpressionType; label: string; emoji: string }[] = [
  { id: "happy", label: "Happy", emoji: "😊" },
  { id: "shy", label: "Shy", emoji: "🤭" },
  { id: "laughing", label: "Laughing", emoji: "😄" },
  { id: "angry", label: "Angry", emoji: "😠" },
  { id: "sleepy", label: "Sleepy", emoji: "😴" },
  { id: "surprised", label: "Surprised", emoji: "😲" },
  { id: "excited", label: "Excited", emoji: "🤩" },
  { id: "sad", label: "Sad", emoji: "🥺" },
];

const POSES: { id: PoseType; label: string }[] = [
  { id: "wave", label: "Waving" },
  { id: "walking", label: "Walking" },
  { id: "standing", label: "Standing" },
  { id: "sitting", label: "Sitting" },
  { id: "dancing", label: "Dancing" },
  { id: "cheer", label: "Cheer" },
  { id: "confident", label: "Confident" },
  { id: "thinking", label: "Thinking" },
  { id: "custom", label: "Idle" },
];

const QUICK_OUTFITS = [
  {
    name: "Violet Zip Hoodie",
    category: "Streetwear",
    patch: { outerwear: "bomber-jacket", outerwearColor: "#9d6bf2", accentColor: "#67e8f9", top: "cropped-rib-top", topColor: "#ffffff", bottom: "tailored-shorts", bottomColor: "#333344", dress: null, indian: null, footwear: "chunky-sneakers", footwearColor: "#f8fafc" },
  },
  {
    name: "Pink & Cyan Bomber",
    category: "Streetwear",
    patch: { outerwear: "bomber-jacket", outerwearColor: "#f9a8d4", accentColor: "#1e1b4b", top: "classic-tee", topColor: "#f8fafc", bottom: "wide-leg-jeans", bottomColor: "#5c7cb8", dress: null, indian: null, footwear: "chunky-sneakers", footwearColor: "#f8fafc" },
  },
  {
    name: "Kanchipuram Saree",
    category: "Indian",
    patch: { indian: "kanchipuram-saree", indianColor: "#be185d", indianSecondary: "#fbbf24", indianFabric: "silk" as const, indianPattern: "embroidered" as const, outerwear: null, dress: null, footwear: "embroidered-juttis", footwearColor: "#fbbf24" },
  },
  {
    name: "Pastel Lehenga",
    category: "Indian",
    patch: { indian: "bridal-lehenga", indianColor: "#a855f7", indianSecondary: "#fde047", indianFabric: "silk" as const, indianPattern: "paisley" as const, outerwear: null, dress: null, footwear: "strappy-heels", footwearColor: "#fde68a" },
  },
  {
    name: "Royal Anarkali",
    category: "Indian",
    patch: { indian: "anarkali-gown", indianColor: "#0f766e", indianSecondary: "#fbbf24", indianFabric: "silk" as const, indianPattern: "embroidered" as const, outerwear: null, dress: null, footwear: "embroidered-juttis", footwearColor: "#fbbf24" },
  },
  {
    name: "Festive Kurta",
    category: "Indian",
    patch: { indian: "festive-kurta", indianColor: "#1d4ed8", indianSecondary: "#fbbf24", indianFabric: "silk" as const, indianPattern: "paisley" as const, outerwear: null, dress: null, footwear: "embroidered-juttis", footwearColor: "#d97706" },
  },
  {
    name: "Coquette Dress",
    category: "Western",
    patch: { dress: "cottage-sundress", dressColor: "#f9a8d4", dressSecondary: "#fff1f2", dressPattern: "polka" as const, dressFabric: "satin" as const, outerwear: null, indian: null, footwear: "strappy-heels", footwearColor: "#fff1f2" },
  },
  {
    name: "Plaid Mini Skirt",
    category: "Western",
    patch: { outerwear: null, dress: null, indian: null, top: "cropped-rib-top", topColor: "#f5d0fe", bottom: "plaid-mini-skirt", bottomColor: "#831843", bottomPattern: "plaid" as const, footwear: "combat-boots", footwearColor: "#18181b" },
  },
];

export function CharacterCreatorStudio({ role }: { role: "avatar" | "buddy" }) {
  const { avatar, buddy, updateAvatar, updateBuddy, saveOutfit, saveAppearance, showToast } = useApp();
  const character = role === "avatar" ? avatar : buddy;
  const update = role === "avatar" ? updateAvatar : updateBuddy;

  const [tab, setTab] = useState<StudioTab>("base");
  const [nameInput, setNameInput] = useState(character.name);

  const tw = character.studio_tweaks || {};
  const setTw = (patch: NonNullable<CharacterData["studio_tweaks"]>) =>
    update({ studio_tweaks: { ...tw, ...patch } });
  const setFace = (patch: Partial<CharacterData["face_params"]>) =>
    update({ face_params: { ...character.face_params, ...patch } });
  const setHair = (patch: Partial<CharacterData["hair_params"]>) =>
    update({ hair_params: { ...character.hair_params, ...patch } });
  const setBody = (patch: Partial<CharacterData["body_params"]>) =>
    update({ body_params: { ...character.body_params, ...patch } });
  const setOutfit = (patch: Partial<CharacterData["outfit_params"]>) =>
    update({ outfit_params: { ...character.outfit_params, ...patch } });

  const activeZoom = TABS.find((t) => t.id === tab)?.zoom || "full";
  const gender = character.gender || (role === "buddy" ? "female" : "male");

  const switchGender = (g: "female" | "male") => {
    const base = g === "female" ? STYLIZED_PRESETS[0].patch : STYLIZED_PRESETS[1].patch;
    update({
      ...base,
      gender: g,
      name: character.name,
    });
    showToast(`Switched ${character.name} to stylized ${g} base ✨`);
  };

  const randomizeLook = () => {
    const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];
    const preset = pick(STYLIZED_PRESETS);
    update({
      ...preset.patch,
      name: character.name,
      face_params: {
        ...(preset.patch.face_params || character.face_params),
        eyeColor: pick(EYE_COLORS),
      },
      hair_params: {
        ...(preset.patch.hair_params || character.hair_params),
        color: pick(HAIR_COLORS),
        highlightColor: pick(["#a855f7", "#f472b6", "#38bdf8", "#2dd4bf", "#fbbf24"]),
      },
      studio_tweaks: {
        ...(preset.patch.studio_tweaks || tw),
        hairTint: null,
        eyeTint: null,
        glassesStyle: pick(["none", "none", "clear", "shades", "rose"] as const),
      },
      expression: pick(EXPRESSIONS).id,
      pose: pick(POSES).id,
    });
    showToast(`Styled a fresh surprise look for ${character.name}!`);
  };

  const resetAll = () => {
    const base = role === "buddy" ? STYLIZED_PRESETS[0].patch : STYLIZED_PRESETS[1].patch;
    update({ ...base, name: character.name });
    showToast(`Reset ${character.name} to signature pastel look.`);
  };

  return (
    <div className="grid gap-5 lg:grid-cols-12 items-start">
      {/* Left: Dreamy Pastel Live 3D Mirror */}
      <div className="lg:col-span-6 space-y-3 lg:sticky lg:top-24">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <input
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              className="rounded-full border border-pink-300/30 bg-white/10 px-4 py-1.5 font-display text-lg font-bold outline-none focus:border-pink-400 w-36"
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
              onClick={randomizeLook}
              className="glass-panel inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold hover:bg-white/10"
            >
              <Shuffle className="h-3.5 w-3.5 text-pink-300" /> Surprise
            </button>
            <button
              onClick={resetAll}
              className="glass-panel inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold text-muted hover:text-foreground"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          </div>
        </div>

        <HumanAvatarViewer
          character={character}
          cameraView={activeZoom}
          heightClass="h-[440px] sm:h-[560px]"
          showControls
        />

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted px-1">
          <span>Every option updates the 3D character live ✨</span>
          <div className="flex items-center gap-3">
            <a href="/avatar-compare" className="font-semibold text-purple-300 hover:underline">
              Compare v4 →
            </a>
            <button
              onClick={() => saveAppearance(role, `${character.name} Look #${Math.floor(Math.random() * 900 + 100)}`)}
              className="font-semibold text-sky-300 hover:underline"
            >
              + Save Appearance
            </button>
            <button
              onClick={() => saveOutfit(`${character.name}'s Look`, role, "stylized", character.outfit_params)}
              className="font-semibold text-pink-300 hover:underline"
            >
              + Save Outfit
            </button>
          </div>
        </div>
      </div>

      {/* Right: Adorable Pastel Customization Drawer */}
      <div className="lg:col-span-6 glass-panel rounded-[2rem] overflow-hidden flex flex-col max-h-[720px]">
        <div className="flex gap-1 overflow-x-auto border-b border-white/10 p-2.5 bg-white/5">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`shrink-0 flex flex-col items-center gap-1 rounded-2xl px-3.5 py-2 text-[11px] font-semibold transition ${
                tab === id
                  ? "bg-gradient-to-br from-pink-500 via-purple-500 to-sky-500 text-white shadow-md"
                  : "text-muted hover:text-foreground hover:bg-white/5"
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </div>

        <div className="p-5 overflow-y-auto space-y-5">
          {tab === "base" && (
            <>
              <div className="space-y-2">
                <Label>Character Base</Label>
                <div className="grid grid-cols-2 gap-2.5">
                  {(["female", "male"] as const).map((g) => (
                    <button
                      key={g}
                      onClick={() => switchGender(g)}
                      className={`rounded-2xl p-3.5 text-sm font-bold border transition ${
                        gender === g
                          ? "border-pink-400 bg-gradient-to-r from-pink-500/25 via-purple-500/20 to-sky-500/25 text-white"
                          : "border-white/10 bg-white/5 text-muted hover:text-foreground"
                      }`}
                    >
                      {g === "female" ? "💖 Female Base" : "💙 Male Base"}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label>Signature Style Presets</Label>
                <div className="grid sm:grid-cols-2 gap-2.5">
                  {STYLIZED_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => {
                        update({ ...p.patch, name: character.name });
                        showToast(`Applied "${p.name}"`);
                      }}
                      className="text-left rounded-2xl border border-white/10 bg-white/5 hover:border-pink-300/45 hover:bg-white/10 p-3.5 transition space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-sm">{p.name}</span>
                        <span className="text-[10px] rounded-full bg-pink-500/15 text-pink-200 px-2 py-0.5 capitalize">
                          {p.gender}
                        </span>
                      </div>
                      <p className="text-[11px] text-muted leading-snug">{p.subtitle}</p>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {tab === "face" && (
            <div className="space-y-5">
              <div className="space-y-2">
                <Label>Skin Tone</Label>
                <div className="flex flex-wrap gap-2">
                  {SKIN_TONES.map((hex) => (
                    <Swatch
                      key={hex}
                      hex={hex}
                      active={(tw.skinTint || character.face_params.skinTone) === hex}
                      onClick={() => {
                        setFace({ skinTone: hex });
                        setTw({ skinTint: hex });
                      }}
                    />
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label>Face Shape</Label>
                <PillRow
                  options={["round", "oval", "heart", "square", "diamond"]}
                  value={character.face_params.faceShape}
                  onChange={(v) => setFace({ faceShape: v as CharacterData["face_params"]["faceShape"] })}
                />
              </div>

              <div className="space-y-2">
                <Label>Glossy Eye Color</Label>
                <div className="flex flex-wrap gap-2">
                  {EYE_COLORS.map((hex) => (
                    <Swatch
                      key={hex}
                      hex={hex}
                      active={(tw.eyeTint || character.face_params.eyeColor) === hex}
                      onClick={() => {
                        setFace({ eyeColor: hex });
                        setTw({ eyeTint: hex });
                      }}
                    />
                  ))}
                </div>
              </div>

              <Slider label="Eye Size" value={character.face_params.eyeSize} min={0.4} max={1.0} onChange={(v) => setFace({ eyeSize: v })} />
              <div className="space-y-2">
                <Label>Eyebrow Style</Label>
                <PillRow
                  options={["soft", "arched", "straight", "bold"]}
                  value={character.face_params.eyebrowStyle}
                  onChange={(v) => setFace({ eyebrowStyle: v as CharacterData["face_params"]["eyebrowStyle"] })}
                />
              </div>
              <Slider label="Cheek Roundness & Blush" value={tw.cheekPuff ?? 0.14} min={0} max={0.6} onChange={(v) => setTw({ cheekPuff: v })} />
              <Slider label="Nose Size" value={character.face_params.noseSize} min={0.1} max={0.85} onChange={(v) => setFace({ noseSize: v })} />
              <Slider label="Freckles" value={character.face_params.freckles} min={0} max={1.0} onChange={(v) => setFace({ freckles: v })} />
              <div className="space-y-2">
                <Label>Lipstick Shade</Label>
                <div className="flex flex-wrap gap-2">
                  {["#c86d78", "#e11d48", "#db2777", "#9f1239", "#d97757", "#b56576", "#9d4edd", "#f4a2a6"].map((hex) => (
                    <Swatch
                      key={hex}
                      hex={hex}
                      active={character.makeup_params.lipstickColor === hex}
                      onClick={() => update({ makeup_params: { ...character.makeup_params, lipstickColor: hex } })}
                    />
                  ))}
                </div>
              </div>
              <Slider label="Lip Fullness" value={character.face_params.lipFullness} min={0.1} max={1.0} onChange={(v) => setFace({ lipFullness: v })} />
              <Slider
                label="Lip Gloss"
                value={character.makeup_params.lipGloss}
                min={0}
                max={1.0}
                onChange={(v) => update({ makeup_params: { ...character.makeup_params, lipGloss: v } })}
              />
              <Toggle label="Cute Beauty Mark" active={character.face_params.beautyMark} onClick={() => setFace({ beautyMark: !character.face_params.beautyMark })} />
            </div>
          )}

          {tab === "hair" && (
            <div className="space-y-5">
              <div className="space-y-2">
                <Label>Sculpted 3D Hairstyle</Label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {HAIR_STYLES.map((hs) => (
                    <button
                      key={hs.id}
                      onClick={() => setHair({ style: hs.id })}
                      className={`rounded-xl px-3 py-2 text-xs font-semibold border transition ${
                        character.hair_params.style === hs.id
                          ? "border-pink-400 bg-gradient-to-r from-pink-500/30 to-purple-500/30 text-white"
                          : "border-white/10 bg-white/5 text-muted hover:text-foreground"
                      }`}
                    >
                      {hs.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label>Base Hair Color</Label>
                <div className="flex flex-wrap gap-2">
                  {HAIR_COLORS.map((hex) => (
                    <Swatch
                      key={hex}
                      hex={hex}
                      active={(tw.hairTint || character.hair_params.color) === hex}
                      onClick={() => {
                        setHair({ color: hex });
                        setTw({ hairTint: hex });
                      }}
                    />
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label>Highlight Streak Color</Label>
                <div className="flex flex-wrap gap-2">
                  {HAIR_COLORS.map((hex) => (
                    <Swatch
                      key={hex}
                      hex={hex}
                      active={(tw.hairTipTint || character.hair_params.highlightColor) === hex}
                      onClick={() => {
                        setHair({ highlightColor: hex });
                        setTw({ hairTipTint: hex });
                      }}
                    />
                  ))}
                </div>
              </div>

              <Slider label="Highlight Strength" value={tw.hairOmbreStrength ?? character.hair_params.highlightStrength} min={0} max={1} onChange={(v) => { setHair({ highlightStrength: v }); setTw({ hairOmbreStrength: v }); }} />
              <Slider label="Hair Gloss & Shine" value={tw.hairShine ?? 0.75} min={0.1} max={1} onChange={(v) => setTw({ hairShine: v })} />
            </div>
          )}

          {tab === "body" && (
            <div className="space-y-5">
              <div className="space-y-2">
                <Label>Build Silhouette</Label>
                <PillRow
                  options={["petite", "slim", "balanced", "athletic", "curvy", "broad"]}
                  value={character.body_params.build}
                  onChange={(v) => setBody({ build: v as CharacterData["body_params"]["build"] })}
                />
              </div>
              <Slider label="Height" value={character.body_params.height} min={0.85} max={1.2} onChange={(v) => setBody({ height: v })} />
              <Slider label="Shoulder Width" value={character.body_params.shoulderWidth} min={0.25} max={0.85} onChange={(v) => setBody({ shoulderWidth: v })} />
              <Slider label="Overall Proportions" value={tw.bodyWidth ?? 1.0} min={0.82} max={1.22} onChange={(v) => setTw({ bodyWidth: v })} />
            </div>
          )}

          {tab === "outfit" && (
            <div className="space-y-5">
              <div className="space-y-2">
                <Label>Quick Complete Outfits (Streetwear, Western &amp; Indian)</Label>
                <div className="grid sm:grid-cols-2 gap-2">
                  {QUICK_OUTFITS.map((o) => (
                    <button
                      key={o.name}
                      onClick={() => {
                        setOutfit(o.patch);
                        showToast(`Dressed ${character.name} in ${o.name}!`);
                      }}
                      className="text-left rounded-xl border border-white/10 bg-white/5 hover:border-pink-400/50 hover:bg-white/10 px-3 py-2.5 transition"
                    >
                      <div className="text-xs font-bold">{o.name}</div>
                      <div className="text-[10px] text-sky-300">{o.category}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label>Jacket / Primary Color</Label>
                <div className="flex flex-wrap gap-2">
                  {CLOTH_SWATCHES.map((hex) => (
                    <Swatch
                      key={hex}
                      hex={hex}
                      active={false}
                      onClick={() => {
                        if (character.outfit_params.indian) setOutfit({ indianColor: hex });
                        else if (character.outfit_params.dress) setOutfit({ dressColor: hex });
                        else if (character.outfit_params.outerwear) setOutfit({ outerwearColor: hex });
                        else setOutfit({ topColor: hex });
                      }}
                    />
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label>Accent / Trim / Zari Color</Label>
                <div className="flex flex-wrap gap-2">
                  {CLOTH_SWATCHES.map((hex) => (
                    <Swatch
                      key={hex}
                      hex={hex}
                      active={false}
                      onClick={() => {
                        if (character.outfit_params.indian) setOutfit({ indianSecondary: hex });
                        else setOutfit({ accentColor: hex, topSecondary: hex });
                      }}
                    />
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label>Bottom / Shoe Color</Label>
                <div className="flex flex-wrap gap-2">
                  {CLOTH_SWATCHES.map((hex) => (
                    <Swatch
                      key={hex}
                      hex={hex}
                      active={false}
                      onClick={() => setOutfit({ bottomColor: hex, footwearColor: hex })}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === "accessories" && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Glasses</Label>
                <PillRow
                  options={["none", "clear", "shades", "gold", "rose"]}
                  value={tw.glassesStyle || "none"}
                  onChange={(v) => setTw({ glassesStyle: v as NonNullable<CharacterData["studio_tweaks"]>["glassesStyle"] })}
                />
              </div>
              <div className="space-y-2">
                <Label>Earrings</Label>
                <PillRow
                  options={["none", "hoops", "jhumkas"]}
                  value={tw.earrings || "none"}
                  onChange={(v) => setTw({ earrings: v as NonNullable<CharacterData["studio_tweaks"]>["earrings"] })}
                />
              </div>
              <div className="space-y-2">
                <Label>Necklace</Label>
                <PillRow
                  options={["none", "choker", "chain", "pearls"]}
                  value={tw.necklace || "none"}
                  onChange={(v) => setTw({ necklace: v as NonNullable<CharacterData["studio_tweaks"]>["necklace"] })}
                />
              </div>
              <div className="space-y-2">
                <Label>Bag</Label>
                <PillRow
                  options={["none", "mini", "tote"]}
                  value={tw.bag || "none"}
                  onChange={(v) => setTw({ bag: v as NonNullable<CharacterData["studio_tweaks"]>["bag"] })}
                />
              </div>
              <div className="space-y-2">
                <Label>Hat</Label>
                <PillRow
                  options={["none", "bucket", "beanie", "cap"]}
                  value={tw.hat || "none"}
                  onChange={(v) => setTw({ hat: v as NonNullable<CharacterData["studio_tweaks"]>["hat"] })}
                />
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                <Toggle label="🎧 Headphones" active={Boolean(tw.headphones)} onClick={() => setTw({ headphones: !tw.headphones })} />
                <Toggle label="🎀 Hairband" active={Boolean(tw.headband)} onClick={() => setTw({ headband: !tw.headband })} />
                <Toggle label="👑 Tiara" active={Boolean(tw.tiara)} onClick={() => setTw({ tiara: !tw.tiara })} />
              </div>
            </div>
          )}

          {tab === "mood" && (
            <div className="space-y-5">
              <div className="space-y-2">
                <Label>Facial Expression</Label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {EXPRESSIONS.map((ex) => (
                    <button
                      key={ex.id}
                      onClick={() => update({ expression: ex.id })}
                      className={`rounded-xl py-2.5 px-2 text-xs font-semibold border transition flex flex-col items-center gap-1 ${
                        character.expression === ex.id
                          ? "border-pink-400 bg-gradient-to-br from-pink-500/30 to-sky-500/30 text-white"
                          : "border-white/10 bg-white/5 text-muted hover:text-foreground"
                      }`}
                    >
                      <span className="text-lg">{ex.emoji}</span>
                      {ex.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label>Animated Pose</Label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {POSES.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => update({ pose: p.id })}
                      className={`rounded-xl py-2.5 px-2 text-xs font-semibold border transition ${
                        character.pose === p.id
                          ? "border-sky-400 bg-gradient-to-r from-purple-500/30 to-sky-500/30 text-white"
                          : "border-white/10 bg-white/5 text-muted hover:text-foreground"
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label>Eye Gaze</Label>
                <PillRow
                  options={["center", "left", "right", "up"]}
                  value={tw.eyeGaze || "center"}
                  onChange={(v) => setTw({ eyeGaze: v as NonNullable<CharacterData["studio_tweaks"]>["eyeGaze"] })}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-pink-200/80">{children}</div>;
}

function Swatch({ hex, active, onClick }: { hex: string; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      aria-label={`Color ${hex}`}
      className={`h-8 w-8 rounded-full border-2 transition ${active ? "border-white scale-110 shadow-lg" : "border-white/25 hover:scale-105"}`}
      style={{ backgroundColor: hex }}
    />
  );
}

function PillRow({ options, value, onChange }: { options: string[]; value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((o) => (
        <button
          key={o}
          onClick={() => onChange(o)}
          className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize border transition ${
            value === o
              ? "border-pink-400 bg-gradient-to-r from-pink-500/35 to-purple-500/35 text-white"
              : "border-white/10 bg-white/5 text-muted hover:text-foreground"
          }`}
        >
          {o}
        </button>
      ))}
    </div>
  );
}

function Slider({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (v: number) => void }) {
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
        className="w-full accent-pink-400 cursor-pointer"
      />
    </div>
  );
}

function Toggle({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`rounded-full px-3.5 py-1.5 text-xs font-semibold border transition ${
        active
          ? "border-sky-300 bg-gradient-to-r from-pink-500/30 to-sky-500/30 text-white"
          : "border-white/10 bg-white/5 text-muted hover:text-foreground"
      }`}
    >
      {label}
    </button>
  );
}

export { Palette, BUDDY_BOY_TWEAKS, NOVA_GIRL_TWEAKS };
