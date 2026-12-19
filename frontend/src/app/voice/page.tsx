"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Globe2,
  Hand,
  Mic,
  MicOff,
  Music2,
  PhoneOff,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Volume2,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { HumanAvatarViewer } from "@/components/avatar3d/HumanAvatarViewer";
import { apiRequest } from "@/lib/api";
import { useApp } from "@/lib/app-context";

type VoiceState = "ready" | "connecting" | "listening" | "thinking" | "speaking" | "muted" | "reconnecting" | "error";

const LANGUAGES = [
  { code: "auto", label: "Auto-detect" },
  { code: "en", label: "English" },
  { code: "te", label: "Telugu" },
  { code: "te-en", label: "Telugu + English" },
  { code: "hi", label: "Hindi" },
  { code: "hi-en", label: "Hindi + English" },
  { code: "ta", label: "Tamil" },
  { code: "ta-en", label: "Tamil + English" },
  { code: "kn", label: "Kannada" },
  { code: "ml", label: "Malayalam" },
  { code: "ko", label: "Korean" },
  { code: "es", label: "Spanish" },
];

const SPEECH_LANG_MAP: Record<string, string> = {
  en: "en-US",
  te: "te-IN",
  "te-en": "te-IN",
  hi: "hi-IN",
  "hi-en": "hi-IN",
  ta: "ta-IN",
  "ta-en": "ta-IN",
  kn: "kn-IN",
  ml: "ml-IN",
  ko: "ko-KR",
  es: "es-ES",
};

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((ev: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export default function VoiceCompanionPage() {
  const { user, buddy, updateBuddy, backendOnline, showToast } = useApp();
  const userName = user?.nickname || user?.preferred_name || "Friend";

  const [state, setState] = useState<VoiceState>("ready");
  const [muted, setMuted] = useState(false);
  const [inCall, setInCall] = useState(false);
  const [providerMode, setProviderMode] = useState<"openai_realtime" | "browser_fallback">("browser_fallback");
  const [detectedLanguage, setDetectedLanguage] = useState("English");
  const [languageOverride, setLanguageOverride] = useState("auto");
  const [micLevel, setMicLevel] = useState(0);
  const [suggestedMood, setSuggestedMood] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [duration, setDuration] = useState(0);

  const pcRef = useRef<RTCPeerConnection | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number>(0);
  const recentTurnsRef = useRef<{ role: string; content: string }[]>([]);
  const inCallRef = useRef(false);
  const mutedRef = useRef(false);
  inCallRef.current = inCall;
  mutedRef.current = muted;

  // Call duration timer
  useEffect(() => {
    if (!inCall) {
      setDuration(0);
      return;
    }
    const id = window.setInterval(() => setDuration((d) => d + 1), 1000);
    return () => window.clearInterval(id);
  }, [inCall]);

  const stopAudioMeter = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    setMicLevel(0);
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
  }, []);

  const startAudioMeter = useCallback((stream: MediaStream) => {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      const src = ctx.createMediaStreamSource(stream);
      src.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      const tick = () => {
        analyser.getByteFrequencyData(data);
        const avg = data.reduce((a, b) => a + b, 0) / data.length;
        setMicLevel(Math.min(1, avg / 95));
        rafRef.current = requestAnimationFrame(tick);
      };
      tick();
    } catch {
      // ignore if audio context unavailable
    }
  }, []);

  const endCall = useCallback(() => {
    inCallRef.current = false;
    setInCall(false);
    setMuted(false);
    setState("ready");
    setErrorMsg(null);
    stopAudioMeter();
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    if (pcRef.current) {
      pcRef.current.close();
      pcRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  }, [stopAudioMeter]);

  useEffect(() => {
    return () => {
      endCall();
    };
  }, [endCall]);

  // Interrupt / Barge-in
  const interruptSpeech = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    if (inCallRef.current) {
      setState(mutedRef.current ? "muted" : "listening");
      showToast("Interrupted — go ahead, I'm listening!");
    }
  }, [showToast]);

  const speakResponse = useCallback(
    (text: string, langCode: string, onDone: () => void) => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        setTimeout(onDone, 1800);
        return;
      }
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = SPEECH_LANG_MAP[langCode] || "en-US";
      utter.rate = 1.02;
      utter.pitch = 1.04;
      setState("speaking");
      utter.onend = () => onDone();
      utter.onerror = () => onDone();
      window.speechSynthesis.speak(utter);
    },
    []
  );

  const handleSpokenUtterance = useCallback(
    async (transcript: string) => {
      if (!transcript.trim() || !inCallRef.current) return;
      setState("thinking");

      let replyText = `Hey ${userName}! I'm ${buddy.name}, your AI best friend. I heard you loud and clear — tell me more!`;
      let langCode = languageOverride === "auto" ? "en" : languageOverride;
      let langLabel = "English";
      let expression: typeof buddy.expression = "smile";
      let mood: string | null = null;

      if (backendOnline) {
        try {
          const res = await apiRequest<{
            reply_text: string;
            detected_language: string;
            language_label: string;
            expression: typeof buddy.expression;
            suggested_mood: string | null;
          }>("/api/voice/turn", {
            method: "POST",
            body: JSON.stringify({
              transcript,
              detected_language: languageOverride === "auto" ? undefined : languageOverride,
              recent_turns: recentTurnsRef.current.slice(-6),
            }),
          });
          replyText = res.reply_text;
          langCode = res.detected_language;
          langLabel = res.language_label;
          expression = res.expression || "smile";
          mood = res.suggested_mood;
        } catch {
          // graceful local reply fallback
        }
      } else {
        const low = transcript.toLowerCase();
        if (low.includes("sad") || low.includes("low")) {
          mood = "sad";
          expression = "caring";
          replyText = `I'm right here with you, ${userName}. Want to talk it out or open a soothing playlist together?`;
        } else if (low.includes("music") || low.includes("song")) {
          mood = "peaceful";
          expression = "excited";
          replyText = `Ooh yes, ${userName}! Tap the Music Lounge button right below whenever you're ready to catch a vibe.`;
        } else if (low.includes("game") || low.includes("play")) {
          expression = "playful";
          replyText = `Challenge accepted, ${userName}! I'm warmed up for Connect Four or Tic-Tac-Toe whenever you are.`;
        } else if (low.includes("ela unnav") || low.includes("mama")) {
          langCode = "te-en";
          langLabel = "Telugu + English";
          replyText = `Super ra ${userName}! Nenu ${buddy.name}, mee AI best friend. Cheppu, ee roju em plan?`;
        } else if (low.includes("kaise ho") || low.includes("yaar")) {
          langCode = "hi-en";
          langLabel = "Hindi + English";
          replyText = `Ekdum mast ${userName}! Main hoon ${buddy.name}, tumhara AI best friend. Batao aaj kya vibe hai?`;
        }
      }

      recentTurnsRef.current = [
        ...recentTurnsRef.current.slice(-6),
        { role: "user", content: transcript },
        { role: "assistant", content: replyText },
      ];
      setDetectedLanguage(langLabel);
      setSuggestedMood(mood);
      updateBuddy({ expression });

      speakResponse(replyText, langCode, () => {
        if (inCallRef.current) {
          setState(mutedRef.current ? "muted" : "listening");
        }
      });
    },
    [backendOnline, buddy.name, languageOverride, speakResponse, updateBuddy, userName]
  );

  const startBrowserVoiceFallback = useCallback(
    (stream: MediaStream) => {
      setProviderMode("browser_fallback");
      startAudioMeter(stream);
      const win = window as unknown as {
        SpeechRecognition?: new () => SpeechRecognitionInstance;
        webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
      };
      const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

      if (!SpeechRec) {
        setState("listening");
        setErrorMsg("Your browser doesn't expose Web Speech recognition. Configure OPENAI_API_KEY on the backend for full WebRTC voice streaming.");
        return;
      }

      const rec = new SpeechRec();
      rec.continuous = true;
      rec.interimResults = false;
      rec.lang = SPEECH_LANG_MAP[languageOverride] || "en-US";

      rec.onresult = (event) => {
        if (mutedRef.current) return;
        let finalText = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          if (event.results[i].isFinal) {
            finalText += event.results[i][0].transcript;
          }
        }
        if (finalText.trim()) {
          handleSpokenUtterance(finalText.trim());
        }
      };

      rec.onerror = (ev) => {
        if (ev.error === "not-allowed") {
          setState("error");
          setErrorMsg("Microphone permission denied. Please allow microphone access to talk.");
        }
      };

      rec.onend = () => {
        if (inCallRef.current && !mutedRef.current) {
          setState("reconnecting");
          setTimeout(() => {
            if (inCallRef.current) {
              try {
                rec.start();
                setState("listening");
              } catch {
                // ignore rapid restart errors
              }
            }
          }, 300);
        }
      };

      recognitionRef.current = rec;
      rec.start();
      setState("listening");

      // Warm spoken greeting so the call feels immediately alive!
      speakResponse(
        `Hey ${userName}! It's ${buddy.name}, your AI best friend. I'm listening — what's on your mind?`,
        languageOverride === "auto" ? "en" : languageOverride,
        () => {
          if (inCallRef.current) setState(mutedRef.current ? "muted" : "listening");
        }
      );
    },
    [buddy.name, handleSpokenUtterance, languageOverride, speakResponse, startAudioMeter, userName]
  );

  const startCall = async () => {
    setErrorMsg(null);
    setState("connecting");
    setInCall(true);
    inCallRef.current = true;

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      streamRef.current = stream;
    } catch {
      setState("error");
      setInCall(false);
      inCallRef.current = false;
      setErrorMsg("Microphone access is required for voice-only conversations. Please enable your mic and retry.");
      return;
    }

    // Attempt OpenAI Realtime API WebRTC session if backend key is configured
    if (backendOnline) {
      try {
        const session = await apiRequest<{
          mode: "openai_realtime" | "browser_fallback";
          client_secret?: { value: string };
          sdp_url?: string;
        }>("/api/voice/realtime-session", { method: "POST" });

        if (session.mode === "openai_realtime" && session.client_secret?.value && session.sdp_url) {
          setProviderMode("openai_realtime");
          const pc = new RTCPeerConnection();
          pcRef.current = pc;

          const audioEl = audioElRef.current || new Audio();
          audioEl.autoplay = true;
          pc.ontrack = (e) => {
            audioEl.srcObject = e.streams[0];
            setState("speaking");
          };
          pc.onconnectionstatechange = () => {
            if (pc.connectionState === "disconnected") setState("reconnecting");
            if (pc.connectionState === "connected") setState("listening");
          };

          pc.addTrack(stream.getTracks()[0]);
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);

          const sdpResp = await fetch(session.sdp_url, {
            method: "POST",
            body: offer.sdp,
            headers: {
              Authorization: `Bearer ${session.client_secret.value}`,
              "Content-Type": "application/sdp",
            },
          });
          if (sdpResp.ok) {
            const answer: RTCSessionDescriptionInit = { type: "answer", sdp: await sdpResp.text() };
            await pc.setRemoteDescription(answer);
            startAudioMeter(stream);
            setState("listening");
            return;
          }
          pc.close();
          pcRef.current = null;
        }
      } catch {
        // seamlessly drop into browser speech fallback
      }
    }

    startBrowserVoiceFallback(stream);
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    mutedRef.current = next;
    if (streamRef.current) {
      streamRef.current.getAudioTracks().forEach((t) => {
        t.enabled = !next;
      });
    }
    if (inCall) setState(next ? "muted" : "listening");
  };

  const handleLanguageChange = async (code: string) => {
    setLanguageOverride(code);
    const label = LANGUAGES.find((l) => l.code === code)?.label || "Auto-detect";
    setDetectedLanguage(code === "auto" ? "Auto-detect" : label);
    if (recognitionRef.current && code !== "auto") {
      recognitionRef.current.lang = SPEECH_LANG_MAP[code] || "en-US";
    }
    if (backendOnline) {
      apiRequest("/api/voice/language-correction", {
        method: "POST",
        body: JSON.stringify({ language_code: code }),
      }).catch(() => {});
    }
    showToast(`Language preference updated to ${label}`);
  };

  const formatTimer = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

  const stateBadge = {
    ready: { label: "Ready to talk", dot: "bg-slate-400" },
    connecting: { label: "Connecting voice...", dot: "bg-amber-400 animate-pulse" },
    listening: { label: "Listening to you", dot: "bg-emerald-400 animate-pulse" },
    thinking: { label: `${buddy.name} is thinking...`, dot: "bg-violet-400 animate-pulse" },
    speaking: { label: `${buddy.name} is speaking`, dot: "bg-pink-400 animate-pulse" },
    muted: { label: "Microphone muted", dot: "bg-amber-500" },
    reconnecting: { label: "Reconnecting...", dot: "bg-amber-400 animate-spin" },
    error: { label: "Check microphone", dot: "bg-rose-500" },
  }[state];

  return (
    <AppShell>
      <audio ref={audioElRef} className="hidden" />
      <div className="mx-auto max-w-5xl space-y-5">
        {/* Top Transparency & Language Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-500/30 bg-violet-500/10 px-3 py-1 text-xs font-semibold text-violet-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              {buddy.name} • AI Companion (Voice Only)
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full glass-panel px-3 py-1 text-xs font-medium">
              <span className={`h-2 w-2 rounded-full ${stateBadge.dot}`} />
              {stateBadge.label}
              {inCall && <span className="ml-1 tabular-nums text-muted">{formatTimer(duration)}</span>}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Globe2 className="h-4 w-4 text-muted" />
            <select
              value={languageOverride}
              onChange={(e) => handleLanguageChange(e.target.value)}
              aria-label="Language detection correction"
              className="rounded-full border border-white/15 bg-surface-elevated px-3 py-1.5 text-xs font-semibold outline-none"
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Central Voice Stage (NO chat bubbles, NO text input, NO message list!) */}
        <div className="relative">
          <HumanAvatarViewer
            character={buddy}
            cameraView="face"
            isSpeaking={state === "speaking"}
            heightClass="h-[420px] sm:h-[500px]"
          />

          {/* Audio-Reactive Aura Visualizer Overlay */}
          <div className="pointer-events-none absolute inset-x-0 bottom-5 flex flex-col items-center gap-2">
            <div className="flex items-end gap-1 h-10 px-5 py-2 rounded-full glass-panel">
              {Array.from({ length: 15 }).map((_, i) => {
                const wave =
                  state === "speaking"
                    ? 0.45 + Math.abs(Math.sin(i * 0.7)) * 0.55
                    : state === "listening"
                    ? Math.max(0.18, micLevel * (0.6 + ((i % 4) * 0.16)))
                    : state === "thinking"
                    ? 0.35
                    : 0.14;
                return (
                  <span
                    key={i}
                    className={`w-1 rounded-full transition-all duration-100 ${
                      state === "speaking"
                        ? "bg-gradient-to-t from-pink-500 to-amber-300 voice-bar"
                        : state === "listening"
                        ? "bg-gradient-to-t from-emerald-400 to-cyan-300"
                        : state === "thinking"
                        ? "bg-violet-400 voice-bar"
                        : "bg-white/30"
                    }`}
                    style={{
                      height: `${Math.round(wave * 28)}px`,
                      animationDelay: `${i * 0.06}s`,
                    }}
                  />
                );
              })}
            </div>
            <span className="rounded-full bg-black/45 px-3 py-1 text-[11px] font-medium text-white/85 backdrop-blur-md">
              Language: {detectedLanguage} • {providerMode === "openai_realtime" ? "OpenAI Realtime WebRTC" : "Local Voice Engine"}
            </span>
          </div>
        </div>

        {/* Error banner if mic denied */}
        {errorMsg && (
          <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-300 text-center">
            {errorMsg}
          </div>
        )}

        {/* Call Control Dock */}
        <div className="flex flex-wrap items-center justify-center gap-3">
          {!inCall ? (
            <button
              onClick={startCall}
              className="btn-primary inline-flex items-center gap-3 rounded-full px-10 py-4 text-base font-bold shadow-aura"
            >
              <Mic className="h-5 w-5" /> Start Voice Conversation
            </button>
          ) : (
            <>
              <button
                onClick={toggleMute}
                aria-label={muted ? "Unmute microphone" : "Mute microphone"}
                className={`flex h-14 w-14 items-center justify-center rounded-full border transition ${
                  muted
                    ? "border-amber-400 bg-amber-500/20 text-amber-300"
                    : "glass-panel hover:bg-white/10"
                }`}
              >
                {muted ? <MicOff className="h-6 w-6" /> : <Mic className="h-6 w-6 text-emerald-400" />}
              </button>

              <button
                onClick={interruptSpeech}
                title="Interrupt AI response (barge-in)"
                className="glass-panel inline-flex items-center gap-2 rounded-full px-5 py-3.5 text-sm font-semibold hover:bg-white/10 transition"
              >
                <Hand className="h-4 w-4 text-violet-400" /> Interrupt
              </button>

              <button
                onClick={endCall}
                className="inline-flex items-center gap-2 rounded-full bg-rose-600 hover:bg-rose-500 px-7 py-3.5 text-sm font-bold text-white shadow-lg transition"
              >
                <PhoneOff className="h-5 w-5" /> End Call
              </button>

              <button
                onClick={() => {
                  endCall();
                  setTimeout(() => startCall(), 200);
                }}
                title="Reconnect voice stream"
                className="flex h-12 w-12 items-center justify-center rounded-full glass-panel hover:bg-white/10 transition"
              >
                <RefreshCw className="h-4 w-4 text-muted" />
              </button>
            </>
          )}
        </div>

        {/* Contextual Music Suggestion Trigger (only when user explicitly mentions a mood) */}
        {suggestedMood && (
          <div className="mx-auto max-w-md glass-panel rounded-2xl p-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs">
              <Music2 className="h-4 w-4 text-pink-400" />
              <span>
                Mood match ready: <strong className="capitalize">{suggestedMood}</strong>
              </span>
            </div>
            <Link
              href={`/music?mood=${suggestedMood}`}
              className="rounded-full bg-pink-500/20 px-3 py-1 text-xs font-semibold text-pink-300 hover:bg-pink-500/30"
            >
              Open Music
            </Link>
          </div>
        )}

        {/* Privacy & Voice Info Footer */}
        <div className="glass-panel rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs text-muted">
          <div className="flex items-center gap-2">
            <Volume2 className="h-4 w-4 text-pink-400" />
            <span>
              Speak naturally in English, Telugu, Hindi, Tamil, Kannada, Malayalam, Korean, Spanish, or mix them freely.
            </span>
          </div>
          <span className="inline-flex items-center gap-1 text-emerald-400 font-medium">
            <Sparkles className="h-3.5 w-3.5" /> Raw audio is never stored
          </span>
        </div>
      </div>
    </AppShell>
  );
}
