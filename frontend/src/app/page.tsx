"use client";

import React from "react";
import { LandingNav } from "@/components/landing/LandingNav";
import { LandingHero } from "@/components/landing/LandingHero";
import { LandingShowcase } from "@/components/landing/LandingShowcase";
import { LandingInfoSections } from "@/components/landing/LandingInfoSections";

export default function LandingPage() {
  return (
    <div className="min-h-screen aura-bg text-foreground overflow-x-hidden">
      <LandingNav />
      <main>
        <LandingHero />
        <LandingShowcase />
        <LandingInfoSections />
      </main>
    </div>
  );
}
