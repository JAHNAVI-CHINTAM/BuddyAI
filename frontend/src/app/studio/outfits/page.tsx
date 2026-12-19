"use client";

import React from "react";
import Link from "next/link";
import { Bookmark, Sparkles, Trash2 } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useApp } from "@/lib/app-context";

export default function SavedOutfitsPage() {
  const { savedOutfits, deleteOutfit, updateAvatar, updateBuddy, avatar, buddy, showToast } = useApp();

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-400">
              <Bookmark className="h-3.5 w-3.5" /> Saved Wardrobe
            </span>
            <h1 className="mt-2 font-display text-4xl font-bold">Saved Outfits</h1>
          </div>
          <Link href="/studio/designer" className="btn-primary rounded-full px-5 py-2.5 text-sm font-semibold">
            + Design New Outfit
          </Link>
        </div>

        {savedOutfits.length === 0 ? (
          <div className="glass-panel rounded-3xl p-12 text-center space-y-4">
            <Sparkles className="h-10 w-10 text-pink-400 mx-auto" />
            <h2 className="font-display text-2xl font-bold">Your closet is waiting for its first look</h2>
            <p className="text-sm text-muted max-w-md mx-auto">
              Visit the Fashion Wardrobe or Custom Outfit Designer to style an ensemble and save it here for instant swapping.
            </p>
            <div className="flex justify-center gap-3">
              <Link href="/studio/wardrobe" className="btn-primary rounded-full px-5 py-2.5 text-sm font-semibold">
                Browse Wardrobe
              </Link>
              <Link href="/studio/designer" className="glass-panel rounded-full px-5 py-2.5 text-sm font-semibold">
                Open Designer
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {savedOutfits.map((outfit) => (
              <div key={outfit.id} className="glass-panel rounded-3xl p-5 space-y-4">
                <div
                  className="h-28 rounded-2xl flex items-end p-3"
                  style={{
                    background: `linear-gradient(135deg, ${outfit.outfit_snapshot.indianColor || outfit.outfit_snapshot.dressColor || outfit.outfit_snapshot.topColor || "#ec4899"}, ${outfit.outfit_snapshot.indianSecondary || outfit.outfit_snapshot.bottomColor || "#6366f1"})`,
                  }}
                >
                  <span className="rounded-full bg-black/45 px-2.5 py-0.5 text-[10px] font-semibold text-white capitalize">
                    {outfit.aesthetic}
                  </span>
                </div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display text-lg font-bold">{outfit.outfit_name}</h3>
                    <p className="text-xs text-muted capitalize">Styled for {outfit.character_role}</p>
                  </div>
                  <button
                    onClick={() => deleteOutfit(outfit.id)}
                    aria-label="Delete outfit"
                    className="rounded-full p-2 text-muted hover:text-rose-400 hover:bg-rose-500/10"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => {
                      updateAvatar({ outfit_params: outfit.outfit_snapshot });
                      showToast(`Dressed ${avatar.name} in "${outfit.outfit_name}"`);
                    }}
                    className="rounded-full bg-pink-500/15 py-2 text-xs font-semibold text-pink-300 hover:bg-pink-500/25"
                  >
                    Wear on {avatar.name}
                  </button>
                  <button
                    onClick={() => {
                      updateBuddy({ outfit_params: outfit.outfit_snapshot });
                      showToast(`Dressed ${buddy.name} in "${outfit.outfit_name}"`);
                    }}
                    className="rounded-full bg-violet-500/15 py-2 text-xs font-semibold text-violet-300 hover:bg-violet-500/25"
                  >
                    Wear on {buddy.name}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
