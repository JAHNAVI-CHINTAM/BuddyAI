"use client";

import React from "react";
import Link from "next/link";
import { Bookmark, Palette, Scissors, Shirt, Sparkles, User } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { HumanAvatarViewer } from "@/components/avatar3d/HumanAvatarViewer";
import { useApp } from "@/lib/app-context";

const STUDIO_LINKS = [
  { href: "/studio/avatar", title: "My Avatar Creator", desc: "Face, body, skin tone, hair textures, glam makeup & poses.", icon: User, color: "from-violet-500 to-indigo-600" },
  { href: "/studio/buddy", title: "My Buddy Creator", desc: "Customize your AI companion independently in 3D.", icon: Sparkles, color: "from-pink-500 to-rose-600" },
  { href: "/studio/wardrobe", title: "Fashion Wardrobe", desc: "Browse Tops, Bottoms, Dresses, Indian Fashion, Outerwear, Footwear & Accessories across 25 aesthetics.", icon: Shirt, color: "from-amber-400 to-pink-500" },
  { href: "/studio/designer", title: "Custom Outfit Designer", desc: "Design custom fabrics, colors, patterns, sleeves, necklines, embroidery & inspiration boards.", icon: Scissors, color: "from-cyan-500 to-violet-600" },
  { href: "/studio/outfits", title: "Saved Outfits", desc: "Manage saved ensembles and swap looks between My Avatar & My Buddy in one tap.", icon: Bookmark, color: "from-emerald-500 to-teal-600" },
];

export default function StudioHubPage() {
  const { avatar, buddy } = useApp();

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-500/15 px-3 py-1 text-xs font-semibold text-violet-400">
              <Palette className="h-3.5 w-3.5" /> 3D Character &amp; Fashion Studio
            </span>
            <h1 className="mt-2 font-display text-4xl font-bold tracking-tight">
              Create your <span className="text-gradient">signature aesthetic</span>.
            </h1>
          </div>
          <Link href="/studio/wardrobe" className="btn-primary rounded-full px-6 py-2.5 text-sm font-semibold self-start">
            Open Wardrobe
          </Link>
        </div>

        <HumanAvatarViewer character={avatar} buddyCharacter={buddy} heightClass="h-[380px] sm:h-[440px]" showControls />

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {STUDIO_LINKS.map(({ href, title, desc, icon: Icon, color }) => (
            <Link key={href} href={href} className="glass-panel rounded-3xl p-5 hover:-translate-y-1 transition space-y-3">
              <div className={`inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br ${color} text-white shadow-lg`}>
                <Icon className="h-5 w-5" />
              </div>
              <h2 className="font-display text-xl font-bold">{title}</h2>
              <p className="text-xs text-muted leading-relaxed">{desc}</p>
            </Link>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
