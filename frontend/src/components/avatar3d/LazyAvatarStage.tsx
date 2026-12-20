"use client";

import React, { useEffect, useRef, useState } from "react";
import { Sparkles } from "lucide-react";
import type { CharacterData } from "@/lib/types";
import { HumanAvatarViewer, type CameraView } from "./HumanAvatarViewer";

interface LazyAvatarStageProps {
  character: CharacterData;
  buddyCharacter?: CharacterData | null;
  cameraView?: CameraView;
  heightClass?: string;
  showControls?: boolean;
  label?: string;
}

/**
 * Defers mounting additional WebGL 3D stages until scrolled close to the viewport,
 * keeping initial hero rendering fast and saving mobile GPU memory.
 */
export function LazyAvatarStage({
  character,
  buddyCharacter = null,
  cameraView = "full",
  heightClass = "h-[360px] sm:h-[420px]",
  showControls = true,
  label = "3D preview loads as you scroll",
}: LazyAvatarStageProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = hostRef.current;
    if (!el || visible) return;
    if (typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          io.disconnect();
        }
      },
      { rootMargin: "220px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [visible]);

  return (
    <div ref={hostRef} className="w-full">
      {visible ? (
        <HumanAvatarViewer
          character={character}
          buddyCharacter={buddyCharacter}
          cameraView={cameraView}
          heightClass={heightClass}
          showControls={showControls}
        />
      ) : (
        <div
          className={`w-full ${heightClass} rounded-[2rem] border border-pink-200/40 flex flex-col items-center justify-center gap-3 text-center px-6`}
          style={{ background: "linear-gradient(120deg, #ffe0ee 0%, #ede4ff 52%, #d3ecff 100%)" }}
        >
          <Sparkles className="h-6 w-6 text-purple-500 animate-pulse" />
          <p className="text-xs font-semibold text-violet-900/75">{label}</p>
        </div>
      )}
    </div>
  );
}
