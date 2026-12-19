"use client";

import React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { CharacterCreatorStudio } from "@/components/avatar3d/CharacterCreatorStudio";

export default function MyAvatarPage() {
  return (
    <AppShell>
      <CharacterCreatorStudio role="avatar" />
    </AppShell>
  );
}
