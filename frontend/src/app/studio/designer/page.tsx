"use client";

import React, { useState } from "react";
import { Save, Scissors, Upload } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { HumanAvatarViewer } from "@/components/avatar3d/HumanAvatarViewer";
import { useApp } from "@/lib/app-context";
import type { FabricType, OutfitParams, PatternType } from "@/lib/types";

const PATTERNS: PatternType[] = ["solid", "stripes", "plaid", "floral", "polka", "paisley", "embroidered", "geometric", "ombre"];
const FABRICS: FabricType[] = ["silk", "velvet", "satin", "cotton", "denim", "leather", "chiffon", "knit", "linen", "fleece", "metallic"];
const SWATCHES = ["#ec4899", "#9d174d", "#4c1d95", "#312e81", "#0f766e", "#f59e0b", "#d4a373", "#18181b", "#f8fafc", "#3b82f6", "#fb7185", "#10b981"];

export default function CustomOutfitDesignerPage() {
  const { avatar, buddy, updateAvatar, updateBuddy, saveOutfit, showToast } = useApp();
  const [target, setTarget] = useState<"avatar" | "buddy">("avatar");
  const [garmentType, setGarmentType] = useState<"top" | "dress" | "indian">("indian");
  const [designName, setDesignName] = useState("Midnight Zardozi Couture");
  const [inspirationPreview, setInspirationPreview] = useState<string | null>(null);

  const char = target === "avatar" ? avatar : buddy;
  const update = target === "avatar" ? updateAvatar : updateBuddy;
  const o = char.outfit_params;

  const setOutfit = (patch: Partial<OutfitParams>) => {
    update({ outfit_params: { ...o, ...patch } });
  };

  const switchBaseGarment = (type: "top" | "dress" | "indian") => {
    setGarmentType(type);
    if (type === "indian") {
      setOutfit({ indian: "kanchipuram-saree", dress: null });
    } else if (type === "dress") {
      setOutfit({ dress: "velvet-evening-gown", indian: null });
    } else {
      setOutfit({ top: "silk-blouse", dress: null, indian: null });
    }
  };

  const primaryColor = garmentType === "indian" ? o.indianColor || "#9d174d" : garmentType === "dress" ? o.dressColor || "#3b0764" : o.topColor || "#ec4899";
  const secondaryColor = garmentType === "indian" ? o.indianSecondary || "#f59e0b" : garmentType === "dress" ? o.dressSecondary || "#f59e0b" : o.topSecondary || "#4c1d95";
  const pattern = (garmentType === "indian" ? o.indianPattern : garmentType === "dress" ? o.dressPattern : o.topPattern) || "embroidered";
  const fabric = (garmentType === "indian" ? o.indianFabric : garmentType === "dress" ? o.dressFabric : o.topFabric) || "silk";

  const updateColor = (which: "primary" | "secondary", hex: string) => {
    if (garmentType === "indian") setOutfit(which === "primary" ? { indianColor: hex } : { indianSecondary: hex });
    else if (garmentType === "dress") setOutfit(which === "primary" ? { dressColor: hex } : { dressSecondary: hex });
    else setOutfit(which === "primary" ? { topColor: hex } : { topSecondary: hex });
  };

  const updatePattern = (p: PatternType) => {
    if (garmentType === "indian") setOutfit({ indianPattern: p });
    else if (garmentType === "dress") setOutfit({ dressPattern: p });
    else setOutfit({ topPattern: p });
  };

  const updateFabric = (f: FabricType) => {
    if (garmentType === "indian") setOutfit({ indianFabric: f });
    else if (garmentType === "dress") setOutfit({ dressFabric: f });
    else setOutfit({ topFabric: f });
  };

  const handleUploadInspiration = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setInspirationPreview(reader.result as string);
      showToast("Inspiration reference loaded into your atelier board.");
    };
    reader.readAsDataURL(file);
  };

  return (
    <AppShell>
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Live 3D Atelier Stage */}
        <div className="lg:col-span-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/15 px-3 py-1 text-xs font-semibold text-amber-300">
                <Scissors className="h-3.5 w-3.5" /> Custom Outfit Designer
              </span>
              <h1 className="mt-1.5 font-display text-3xl font-bold">{designName}</h1>
            </div>
            <div className="flex rounded-full bg-black/10 dark:bg-white/5 p-1 text-xs font-semibold">
              <button onClick={() => setTarget("avatar")} className={`rounded-full px-3 py-1 ${target === "avatar" ? "bg-pink-500 text-white" : "text-muted"}`}>
                {avatar.name}
              </button>
              <button onClick={() => setTarget("buddy")} className={`rounded-full px-3 py-1 ${target === "buddy" ? "bg-violet-500 text-white" : "text-muted"}`}>
                {buddy.name}
              </button>
            </div>
          </div>

          <HumanAvatarViewer character={char} heightClass="h-[460px] sm:h-[540px]" showControls />

          {inspirationPreview && (
            <div className="glass-panel rounded-2xl p-3 flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={inspirationPreview} alt="Fashion inspiration" className="h-16 w-16 rounded-xl object-cover" />
              <div className="text-xs">
                <div className="font-bold">Inspiration Reference</div>
                <p className="text-muted">Color-match and layer directly on your 3D garment above.</p>
              </div>
            </div>
          )}
        </div>

        {/* Design Studio Panel */}
        <div className="lg:col-span-6 glass-panel rounded-3xl p-6 space-y-5 max-h-[700px] overflow-y-auto">
          <div className="flex gap-2">
            <input
              value={designName}
              onChange={(e) => setDesignName(e.target.value)}
              placeholder="Name your design"
              className="flex-1 rounded-full border border-white/15 bg-black/5 dark:bg-white/5 px-4 py-2 text-sm outline-none focus:border-pink-500"
            />
            <button
              onClick={() => saveOutfit(designName, target, "couture", o)}
              className="btn-primary inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-semibold"
            >
              <Save className="h-4 w-4" /> Save Design
            </button>
          </div>

          {/* Base Garment */}
          <div>
            <Label text="Base Silhouette" />
            <div className="grid grid-cols-3 gap-2">
              {([["top", "Top / Blouse"], ["dress", "Gown / Dress"], ["indian", "Saree / Lehenga"]] as const).map(([id, lbl]) => (
                <button
                  key={id}
                  onClick={() => switchBaseGarment(id)}
                  className={`rounded-2xl py-2.5 text-xs font-semibold transition ${
                    garmentType === id ? "bg-gradient-to-r from-pink-500 to-violet-600 text-white" : "bg-black/5 dark:bg-white/5 text-muted"
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          {/* Colors */}
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <Label text="Primary Color" />
              <div className="flex flex-wrap gap-1.5">
                {SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    onClick={() => updateColor("primary", hex)}
                    className={`h-7 w-7 rounded-full border-2 ${primaryColor === hex ? "border-pink-400 scale-110" : "border-white/20"}`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
                <input
                  type="color"
                  value={primaryColor}
                  onChange={(e) => updateColor("primary", e.target.value)}
                  className="h-7 w-7 rounded-full cursor-pointer bg-transparent border-0"
                />
              </div>
            </div>
            <div>
              <Label text="Secondary / Border Color" />
              <div className="flex flex-wrap gap-1.5">
                {SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    onClick={() => updateColor("secondary", hex)}
                    className={`h-7 w-7 rounded-full border-2 ${secondaryColor === hex ? "border-amber-400 scale-110" : "border-white/20"}`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
                <input
                  type="color"
                  value={secondaryColor}
                  onChange={(e) => updateColor("secondary", e.target.value)}
                  className="h-7 w-7 rounded-full cursor-pointer bg-transparent border-0"
                />
              </div>
            </div>
          </div>

          {/* Pattern */}
          <div>
            <Label text="Pattern & Print" />
            <div className="flex flex-wrap gap-1.5">
              {PATTERNS.map((p) => (
                <button
                  key={p}
                  onClick={() => updatePattern(p)}
                  className={`rounded-full px-3 py-1.5 text-xs font-medium capitalize transition ${
                    pattern === p ? "bg-gradient-to-r from-pink-500 to-violet-600 text-white" : "bg-black/5 dark:bg-white/5 text-muted"
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          {/* Fabric */}
          <div>
            <Label text="Fabric Finish" />
            <div className="flex flex-wrap gap-1.5">
              {FABRICS.map((f) => (
                <button
                  key={f}
                  onClick={() => updateFabric(f)}
                  className={`rounded-full px-3 py-1.5 text-xs font-medium capitalize transition ${
                    fabric === f ? "bg-gradient-to-r from-amber-400 to-pink-500 text-white" : "bg-black/5 dark:bg-white/5 text-muted"
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          {/* Tailoring details */}
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <Label text="Sleeves" />
              <div className="flex flex-wrap gap-1.5">
                {(["sleeveless", "cap", "short", "elbow", "long", "bell"] as const).map((s) => (
                  <button
                    key={s}
                    onClick={() => setOutfit({ sleeveStyle: s })}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-medium capitalize ${
                      o.sleeveStyle === s ? "bg-violet-500 text-white" : "bg-black/5 dark:bg-white/5 text-muted"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <Label text="Length" />
              <div className="flex flex-wrap gap-1.5">
                {(["cropped", "regular", "mini", "midi", "maxi"] as const).map((l) => (
                  <button
                    key={l}
                    onClick={() => setOutfit({ garmentLength: l })}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-medium capitalize ${
                      o.garmentLength === l ? "bg-violet-500 text-white" : "bg-black/5 dark:bg-white/5 text-muted"
                    }`}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Embroidery & Embellishments */}
          <div>
            <Label text="Embroidery & Embellishments" />
            <div className="flex flex-wrap gap-1.5">
              {(["none", "zardozi", "floral_thread", "mirror_work", "minimal_trim"] as const).map((em) => (
                <button
                  key={em}
                  onClick={() => setOutfit({ embroidery: em })}
                  className={`rounded-full px-3 py-1.5 text-xs font-medium capitalize ${
                    o.embroidery === em ? "bg-gradient-to-r from-amber-400 to-rose-500 text-white" : "bg-black/5 dark:bg-white/5 text-muted"
                  }`}
                >
                  {em.replace("_", " ")}
                </button>
              ))}
            </div>
          </div>

          {/* Upload Fashion Inspiration */}
          <label className="flex items-center justify-center gap-2 rounded-2xl border border-dashed border-white/25 bg-black/5 dark:bg-white/5 p-4 text-xs font-semibold text-muted hover:text-foreground hover:border-pink-400 cursor-pointer transition">
            <Upload className="h-4 w-4 text-pink-400" />
            Upload Inspiration Reference Image (PNG/JPEG/WebP)
            <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleUploadInspiration} className="hidden" />
          </label>
        </div>
      </div>
    </AppShell>
  );
}

function Label({ text }: { text: string }) {
  return <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-muted mb-2">{text}</p>;
}
