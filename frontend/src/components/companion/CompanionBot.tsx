"use client";

import React from "react";
import { Sparkles } from "lucide-react";

export type BotGender = "female" | "male";
export type BotMoodState =
  | "ready"
  | "connecting"
  | "listening"
  | "thinking"
  | "speaking"
  | "muted"
  | "reconnecting"
  | "error";

interface CompanionBotProps {
  name: string;
  gender: BotGender;
  state?: BotMoodState;
  micLevel?: number;
  size?: "sm" | "md" | "lg";
  onGenderChange?: (g: BotGender) => void;
  showSwitcher?: boolean;
}

/**
 * Single fixed BuddyAI companion bot with clean Female / Male appearance.
 * Instant-loading SVG + CSS glass orb with expressive blinking eyes,
 * audio-reactive speaking mouth, and ambient aura rings.
 */
export function CompanionBot({
  name,
  gender,
  state = "ready",
  micLevel = 0,
  size = "lg",
  onGenderChange,
  showSwitcher = false,
}: CompanionBotProps) {
  const isFemale = gender === "female";

  const palette = isFemale
    ? {
        aura: "from-pink-500/35 via-fuchsia-500/25 to-amber-400/20",
        ring: "border-pink-400/45",
        shellFrom: "#fdf2f8",
        shellTo: "#e9d5ff",
        accent: "#ec4899",
        accent2: "#a855f7",
        visor: "#231233",
        eyeGlow: "#f9a8d4",
        badge: "bg-pink-500/15 text-pink-300 border-pink-400/30",
        btnActive: "bg-gradient-to-r from-pink-500 to-fuchsia-600 text-white shadow-md",
      }
    : {
        aura: "from-cyan-500/35 via-indigo-500/25 to-blue-500/20",
        ring: "border-cyan-400/45",
        shellFrom: "#eff6ff",
        shellTo: "#c7d2fe",
        accent: "#06b6d4",
        accent2: "#6366f1",
        visor: "#0f172a",
        eyeGlow: "#67e8f9",
        badge: "bg-cyan-500/15 text-cyan-300 border-cyan-400/30",
        btnActive: "bg-gradient-to-r from-cyan-500 to-indigo-600 text-white shadow-md",
      };

  const dims =
    size === "sm" ? "h-44 w-44" : size === "md" ? "h-60 w-60" : "h-72 w-72 sm:h-80 sm:w-80";

  const pulseScale =
    state === "speaking"
      ? 1.045
      : state === "listening"
      ? 1 + micLevel * 0.06
      : 1;

  const isTalking = state === "speaking";
  const isThinking = state === "thinking" || state === "connecting" || state === "reconnecting";

  return (
    <div className="flex flex-col items-center gap-5">
      <div className={`relative flex items-center justify-center ${dims}`}>
        {/* Outer Glowing Aura */}
        <div
          className={`absolute inset-0 rounded-full bg-gradient-to-tr ${palette.aura} blur-3xl transition-transform duration-150`}
          style={{ transform: `scale(${state === "listening" ? 1.1 + micLevel * 0.25 : state === "speaking" ? 1.2 : 1})` }}
        />

        {/* Orbiting Glass Ring */}
        <div
          className={`absolute inset-3 rounded-full border border-dashed ${palette.ring} ${
            isThinking ? "animate-spin" : "animate-orbit-slow"
          }`}
          style={{ animationDuration: isThinking ? "4s" : "22s" }}
        />
        <div
          className={`absolute inset-7 rounded-full border ${palette.ring} ${
            state === "listening" || state === "speaking" ? "animate-pulse-aura" : "opacity-60"
          }`}
        />

        {/* Fixed Bot Character (Clean Expressive Vector Bot) */}
        <div
          className="relative z-10 w-[68%] h-[68%] transition-transform duration-150 animate-float-slow"
          style={{ transform: `scale(${pulseScale})` }}
        >
          <svg viewBox="0 0 220 220" className="w-full h-full drop-shadow-2xl" role="img" aria-label={`${name} (${gender} AI bot)`}>
            <defs>
              <linearGradient id={`shell-${gender}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor={palette.shellFrom} />
                <stop offset="100%" stopColor={palette.shellTo} />
              </linearGradient>
              <linearGradient id={`trim-${gender}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor={palette.accent} />
                <stop offset="100%" stopColor={palette.accent2} />
              </linearGradient>
              <radialGradient id={`visor-${gender}`} cx="50%" cy="35%" r="70%">
                <stop offset="0%" stopColor="#312e4f" />
                <stop offset="100%" stopColor={palette.visor} />
              </radialGradient>
            </defs>

            {/* Antenna / Accent Crown */}
            <line x1="110" y1="22" x2="110" y2="44" stroke={`url(#trim-${gender})`} strokeWidth="5" strokeLinecap="round" />
            <circle cx="110" cy="18" r="8" fill={`url(#trim-${gender})`}>
              {(state === "speaking" || state === "listening" || isThinking) && (
                <animate attributeName="opacity" values="1;0.45;1" dur="1.1s" repeatCount="indefinite" />
              )}
            </circle>

            {/* Side Ear Pods / Headphones */}
            <rect x="26" y="88" width="18" height="44" rx="9" fill={`url(#trim-${gender})`} />
            <rect x="176" y="88" width="18" height="44" rx="9" fill={`url(#trim-${gender})`} />

            {/* Subtle Gender Styling Accent (sleek bow/crest for Female, visor fin for Male) */}
            {isFemale ? (
              <g transform="translate(152, 46) rotate(22)">
                <path d="M0 0 C-14 -14, -24 4, 0 6 C24 4, 14 -14, 0 0 Z" fill={`url(#trim-${gender})`} />
                <circle cx="0" cy="3" r="4.5" fill="#fef3c7" />
              </g>
            ) : (
              <path d="M74 44 L110 30 L146 44 Z" fill={`url(#trim-${gender})`} opacity="0.9" />
            )}

            {/* Rounded Ceramic Bot Head */}
            <rect x="38" y="42" width="144" height="122" rx="54" fill={`url(#shell-${gender})`} stroke="#ffffff" strokeWidth="3" />

            {/* Glossy Screen Visor */}
            <rect x="54" y="66" width="112" height="72" rx="30" fill={`url(#visor-${gender})`} />

            {/* Soft Screen Glare */}
            <ellipse cx="86" cy="78" rx="22" ry="6" fill="#ffffff" opacity="0.1" />

            {/* Expressive Glowing Eyes */}
            <g fill={palette.eyeGlow}>
              {state === "muted" ? (
                <>
                  <rect x="76" y="96" width="22" height="5" rx="2.5" />
                  <rect x="122" y="96" width="22" height="5" rx="2.5" />
                </>
              ) : isThinking ? (
                <>
                  <circle cx="87" cy="96" r="8">
                    <animate attributeName="cx" values="84;91;84" dur="1.4s" repeatCount="indefinite" />
                  </circle>
                  <circle cx="133" cy="96" r="8">
                    <animate attributeName="cx" values="130;137;130" dur="1.4s" repeatCount="indefinite" />
                  </circle>
                </>
              ) : (
                <>
                  <ellipse cx="87" cy="96" rx="9" ry="12">
                    <animate attributeName="ry" values="12;12;1.5;12" keyTimes="0;0.92;0.96;1" dur="4.2s" repeatCount="indefinite" />
                  </ellipse>
                  <ellipse cx="133" cy="96" rx="9" ry="12">
                    <animate attributeName="ry" values="12;12;1.5;12" keyTimes="0;0.92;0.96;1" dur="4.2s" repeatCount="indefinite" />
                  </ellipse>
                  {/* Tiny Eye Catchlights */}
                  <circle cx="83" cy="91" r="3" fill="#ffffff" />
                  <circle cx="129" cy="91" r="3" fill="#ffffff" />
                </>
              )}
            </g>

            {/* Subtle Cheeks */}
            {isFemale && (
              <>
                <ellipse cx="72" cy="112" rx="7" ry="4" fill="#f472b6" opacity="0.45" />
                <ellipse cx="148" cy="112" rx="7" ry="4" fill="#f472b6" opacity="0.45" />
              </>
            )}

            {/* Animated Speaking / Smiling Mouth */}
            {isTalking ? (
              <g fill={palette.eyeGlow}>
                <rect x="93" y="116" width="6" height="14" rx="3">
                  <animate attributeName="height" values="6;16;8;14;6" dur="0.45s" repeatCount="indefinite" />
                </rect>
                <rect x="103" y="112" width="6" height="20" rx="3">
                  <animate attributeName="height" values="12;22;8;18;12" dur="0.38s" repeatCount="indefinite" />
                </rect>
                <rect x="113" y="114" width="6" height="16" rx="3">
                  <animate attributeName="height" values="8;20;10;16;8" dur="0.42s" repeatCount="indefinite" />
                </rect>
                <rect x="123" y="117" width="6" height="12" rx="3">
                  <animate attributeName="height" values="5;14;7;12;5" dur="0.48s" repeatCount="indefinite" />
                </rect>
              </g>
            ) : (
              <path
                d="M95 119 Q110 131 125 119"
                fill="none"
                stroke={palette.eyeGlow}
                strokeWidth="4.5"
                strokeLinecap="round"
              />
            )}

            {/* Sleek Rounded Shoulders / Collar */}
            <path
              d="M66 196 C66 172, 154 172, 154 196 L154 204 C154 210, 66 210, 66 204 Z"
              fill={`url(#shell-${gender})`}
              stroke="#ffffff"
              strokeWidth="2.5"
            />
            <circle cx="110" cy="190" r="8" fill={`url(#trim-${gender})`} />
          </svg>
        </div>
      </div>

      {/* Name + AI Transparency Pill */}
      <div className="flex flex-col items-center gap-2">
        <span className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-semibold ${palette.badge}`}>
          <Sparkles className="h-3.5 w-3.5" />
          {name} • {isFemale ? "Female" : "Male"} AI Bot
        </span>

        {showSwitcher && onGenderChange && (
          <div className="inline-flex rounded-full glass-panel p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => onGenderChange("female")}
              className={`rounded-full px-4 py-1.5 transition ${
                isFemale ? palette.btnActive : "text-muted hover:text-foreground"
              }`}
            >
              Female
            </button>
            <button
              type="button"
              onClick={() => onGenderChange("male")}
              className={`rounded-full px-4 py-1.5 transition ${
                !isFemale ? palette.btnActive : "text-muted hover:text-foreground"
              }`}
            >
              Male
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
