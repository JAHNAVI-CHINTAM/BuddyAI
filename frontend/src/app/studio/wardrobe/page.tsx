"use client";

import React, { useMemo, useState } from "react";
import { Bookmark, Check, Search, Shirt, Sparkles } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { HumanAvatarViewer } from "@/components/avatar3d/HumanAvatarViewer";
import { useApp } from "@/lib/app-context";
import {
  FASHION_AESTHETICS,
  FASHION_CATEGORIES,
  LOCAL_ACCESSORIES,
  LOCAL_CLOTHING_CATALOG,
} from "@/lib/fashion-catalog";
import type { ClothingItemDTO } from "@/lib/types";

export default function WardrobePage() {
  const { avatar, buddy, updateAvatar, updateBuddy, saveOutfit, showToast } = useApp();

  const [target, setTarget] = useState<"avatar" | "buddy">("avatar");
  const [category, setCategory] = useState("all");
  const [aesthetic, setAesthetic] = useState("all");
  const [search, setSearch] = useState("");
  const [outfitName, setOutfitName] = useState("");

  const activeChar = target === "avatar" ? avatar : buddy;
  const updateChar = target === "avatar" ? updateAvatar : updateBuddy;

  const filteredItems = useMemo(() => {
    return LOCAL_CLOTHING_CATALOG.filter((item) => {
      if (category !== "all" && item.category !== category) return false;
      if (aesthetic !== "all" && item.aesthetic !== aesthetic) return false;
      if (search && !`${item.name} ${item.sub_type} ${item.aesthetic}`.toLowerCase().includes(search.toLowerCase())) {
        return false;
      }
      return true;
    });
  }, [category, aesthetic, search]);

  const applyItem = (item: ClothingItemDTO) => {
    const o = { ...activeChar.outfit_params };
    if (item.layer_slot === "top") {
      o.top = item.slug;
      o.topColor = item.default_color;
      o.topSecondary = item.secondary_color;
      o.topPattern = item.pattern;
      o.topFabric = item.fabric;
      o.dress = null;
      o.indian = null;
    } else if (item.layer_slot === "bottom") {
      o.bottom = item.slug;
      o.bottomColor = item.default_color;
      o.bottomPattern = item.pattern;
      o.dress = null;
      o.indian = null;
    } else if (item.layer_slot === "dress") {
      o.dress = item.slug;
      o.dressColor = item.default_color;
      o.dressSecondary = item.secondary_color;
      o.dressPattern = item.pattern;
      o.dressFabric = item.fabric;
      o.indian = null;
    } else if (item.layer_slot === "indian") {
      o.indian = item.slug;
      o.indianColor = item.default_color;
      o.indianSecondary = item.secondary_color;
      o.indianPattern = item.pattern;
      o.indianFabric = item.fabric;
      o.dress = null;
    } else if (item.layer_slot === "outerwear") {
      o.outerwear = o.outerwear === item.slug ? null : item.slug;
      o.outerwearColor = item.default_color;
    } else if (item.layer_slot === "footwear") {
      o.footwear = item.slug;
      o.footwearColor = item.default_color;
    }
    updateChar({ outfit_params: o });
    showToast(`Styled ${activeChar.name} in ${item.name}`);
  };

  const toggleAccessory = (slug: string) => {
    const existing = activeChar.outfit_params.accessories || [];
    const next = existing.includes(slug) ? existing.filter((s) => s !== slug) : [...existing, slug];
    updateChar({ outfit_params: { ...activeChar.outfit_params, accessories: next } });
  };

  const handleSave = async () => {
    const name = outfitName.trim() || `${activeChar.name} Look #${Math.floor(Math.random() * 900 + 100)}`;
    await saveOutfit(name, target, aesthetic === "all" ? "custom" : aesthetic, activeChar.outfit_params);
    setOutfitName("");
  };

  return (
    <AppShell>
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Live 3D Fitting Room */}
        <div className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <h1 className="font-display text-3xl font-bold flex items-center gap-2">
              <Shirt className="h-6 w-6 text-pink-400" /> Wardrobe
            </h1>
            <div className="flex rounded-full bg-black/10 dark:bg-white/5 p-1 text-xs font-semibold">
              <button
                onClick={() => setTarget("avatar")}
                className={`rounded-full px-3.5 py-1.5 transition ${target === "avatar" ? "bg-gradient-to-r from-pink-500 to-violet-600 text-white" : "text-muted"}`}
              >
                {avatar.name}
              </button>
              <button
                onClick={() => setTarget("buddy")}
                className={`rounded-full px-3.5 py-1.5 transition ${target === "buddy" ? "bg-gradient-to-r from-pink-500 to-violet-600 text-white" : "text-muted"}`}
              >
                {buddy.name}
              </button>
            </div>
          </div>

          <HumanAvatarViewer character={activeChar} heightClass="h-[460px] sm:h-[520px]" showControls />

          <div className="glass-panel rounded-2xl p-3 flex items-center gap-2">
            <input
              value={outfitName}
              onChange={(e) => setOutfitName(e.target.value)}
              placeholder="Name this outfit ensemble..."
              className="flex-1 bg-transparent px-2 text-sm outline-none"
            />
            <button onClick={handleSave} className="btn-primary inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold">
              <Bookmark className="h-3.5 w-3.5" /> Save Look
            </button>
          </div>
        </div>

        {/* Right Fashion Catalog */}
        <div className="lg:col-span-7 glass-panel rounded-3xl p-5 space-y-5 max-h-[720px] overflow-y-auto">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search saree, hoodie, blazer, old money, y2k..."
                className="w-full rounded-full border border-white/15 bg-black/5 dark:bg-white/5 pl-10 pr-4 py-2 text-sm outline-none focus:border-pink-500"
              />
            </div>
            <select
              value={aesthetic}
              onChange={(e) => setAesthetic(e.target.value)}
              className="rounded-full border border-white/15 bg-surface-elevated px-4 py-2 text-xs font-semibold capitalize outline-none"
            >
              {FASHION_AESTHETICS.map((a) => (
                <option key={a} value={a}>
                  {a === "all" ? "All 25 Aesthetics" : a}
                </option>
              ))}
            </select>
          </div>

          {/* Categories */}
          <div className="flex flex-wrap gap-1.5">
            {FASHION_CATEGORIES.map((c) => (
              <button
                key={c.slug}
                onClick={() => setCategory(c.slug)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  category === c.slug
                    ? "bg-gradient-to-r from-pink-500 to-violet-600 text-white"
                    : "bg-black/5 dark:bg-white/5 text-muted hover:text-foreground"
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>

          {/* Clothing Grid */}
          <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
            {filteredItems.map((item) => {
              const worn =
                activeChar.outfit_params.top === item.slug ||
                activeChar.outfit_params.bottom === item.slug ||
                activeChar.outfit_params.dress === item.slug ||
                activeChar.outfit_params.indian === item.slug ||
                activeChar.outfit_params.outerwear === item.slug ||
                activeChar.outfit_params.footwear === item.slug;
              return (
                <button
                  key={item.slug}
                  onClick={() => applyItem(item)}
                  className={`group rounded-2xl border p-3 text-left transition ${
                    worn ? "border-pink-500 bg-pink-500/10" : "border-white/10 bg-black/5 dark:bg-white/5 hover:border-violet-500/50"
                  }`}
                >
                  <div
                    className="h-20 rounded-xl mb-2.5 flex items-end justify-between p-2 shadow-inner"
                    style={{
                      background: `linear-gradient(135deg, ${item.default_color}, ${item.secondary_color || item.default_color})`,
                    }}
                  >
                    <span className="rounded-full bg-black/45 px-2 py-0.5 text-[10px] font-semibold text-white capitalize backdrop-blur-sm">
                      {item.fabric} • {item.pattern}
                    </span>
                    {worn && (
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-pink-500 text-white">
                        <Check className="h-3 w-3" />
                      </span>
                    )}
                  </div>
                  <div className="text-xs font-bold leading-snug">{item.name}</div>
                  <div className="text-[10px] text-muted capitalize mt-0.5">{item.aesthetic}</div>
                </button>
              );
            })}
          </div>

          {/* Accessories Drawer */}
          <div className="space-y-3 pt-2 border-t border-white/10">
            <h2 className="text-xs font-bold uppercase tracking-[0.18em] text-muted flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-amber-400" /> Accessories &amp; Jewellery
            </h2>
            <div className="flex flex-wrap gap-2">
              {LOCAL_ACCESSORIES.map((acc) => {
                const active = activeChar.outfit_params.accessories?.includes(acc.slug);
                return (
                  <button
                    key={acc.slug}
                    onClick={() => toggleAccessory(acc.slug)}
                    className={`rounded-full px-3 py-1.5 text-xs font-medium border transition ${
                      active
                        ? "border-amber-400 bg-amber-400/15 text-amber-300"
                        : "border-white/10 bg-black/5 dark:bg-white/5 text-muted hover:text-foreground"
                    }`}
                  >
                    {active ? "✓ " : "+ "}
                    {acc.name}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
