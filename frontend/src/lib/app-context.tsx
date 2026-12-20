"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { apiRequest, clearStoredTokens, getStoredToken, setStoredTokens } from "./api";
import { LOCAL_MUSIC_TRACKS } from "./music-catalog";
import { synthAudio } from "./synth-audio";
import type { BotGender, MemoryItem, MusicTrack, UserProfile } from "./types";

interface MusicState {
  currentTrack: MusicTrack | null;
  isPlaying: boolean;
  volume: number;
  favourites: string[];
  recentlyPlayed: MusicTrack[];
  playlists: { id: string; name: string; mood: string; tracks: MusicTrack[] }[];
}

interface AppContextValue {
  user: UserProfile | null;
  backendOnline: boolean;
  authReady: boolean;
  theme: "light" | "dark";
  toggleTheme: () => void;
  setTheme: (t: "light" | "dark") => void;
  botName: string;
  botGender: BotGender;
  setBotGender: (g: BotGender) => void;
  setBotName: (name: string) => void;
  memories: MemoryItem[];
  memoryConsent: boolean;
  setMemoryConsent: (enabled: boolean) => void;
  addMemory: (category: string, key: string, value: string, consentGranted: boolean) => Promise<void>;
  toggleMemory: (id: string) => Promise<void>;
  deleteMemory: (id: string) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, username: string, password: string, preferredName: string, companionName: string) => Promise<void>;
  logout: () => void;
  updateNames: (preferredName: string, companionName: string, nickname?: string) => Promise<void>;
  completeOnboarding: (data: {
    preferred_name: string;
    nickname?: string;
    companion_name: string;
    bot_gender: BotGender;
    primary_language: string;
    voice_id: string;
    personality_preset: string;
    preferred_genres: string[];
    memory_consent_enabled: boolean;
    external_ai_disclosure_ack: boolean;
  }) => Promise<void>;
  music: MusicState;
  playTrack: (track: MusicTrack) => void;
  togglePlayPause: () => void;
  nextTrack: () => void;
  prevTrack: () => void;
  setVolume: (v: number) => void;
  toggleFavouriteTrack: (track: MusicTrack) => void;
  createPlaylist: (name: string, mood: string, tracks: MusicTrack[]) => void;
  toast: string | null;
  showToast: (msg: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);
const LS_KEY = "buddyai_bot_state_v1";

interface LocalPersisted {
  user: UserProfile | null;
  botName: string;
  botGender: BotGender;
  memories: MemoryItem[];
  memoryConsent: boolean;
  favourites: string[];
  playlists: { id: string; name: string; mood: string; tracks: MusicTrack[] }[];
  theme: "light" | "dark";
}

function readLocal(): Partial<LocalPersisted> {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(localStorage.getItem(LS_KEY) || "{}");
  } catch {
    return {};
  }
}

function writeLocal(data: Partial<LocalPersisted>) {
  if (typeof window === "undefined") return;
  try {
    const prev = readLocal();
    localStorage.setItem(LS_KEY, JSON.stringify({ ...prev, ...data }));
  } catch {
    // ignore storage quota errors
  }
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [backendOnline, setBackendOnline] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [theme, setThemeState] = useState<"light" | "dark">("dark");
  const [botName, setBotNameState] = useState("Nova");
  const [botGender, setBotGenderState] = useState<BotGender>("female");
  const [memories, setMemories] = useState<MemoryItem[]>([]);
  const [memoryConsent, setMemoryConsentState] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [music, setMusic] = useState<MusicState>({
    currentTrack: null,
    isPlaying: false,
    volume: 0.55,
    favourites: [],
    recentlyPlayed: [],
    playlists: [
      {
        id: "pl-peaceful",
        name: "Peaceful Evening Glow",
        mood: "peaceful",
        tracks: LOCAL_MUSIC_TRACKS.filter((t) => ["peaceful", "relaxed", "sleepy"].includes(t.mood)).slice(0, 4),
      },
    ],
  });

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((prev) => (prev === msg ? null : prev)), 3200);
  }, []);

  const applyTheme = useCallback((t: "light" | "dark") => {
    setThemeState(t);
    if (typeof document !== "undefined") {
      document.documentElement.classList.toggle("dark", t === "dark");
    }
    writeLocal({ theme: t });
  }, []);

  const toggleTheme = useCallback(() => {
    applyTheme(theme === "dark" ? "light" : "dark");
  }, [theme, applyTheme]);

  const setBotGender = useCallback(
    (g: BotGender) => {
      setBotGenderState(g);
      writeLocal({ botGender: g });
      showToast(`Switched bot to ${g === "female" ? "Female" : "Male"}.`);
    },
    [showToast]
  );

  const setBotName = useCallback((name: string) => {
    const clean = name.trim() || "Nova";
    setBotNameState(clean);
    writeLocal({ botName: clean });
  }, []);

  useEffect(() => {
    const saved = readLocal();
    applyTheme(saved.theme || "dark");
    if (saved.botName) setBotNameState(saved.botName);
    if (saved.botGender) setBotGenderState(saved.botGender);
    if (saved.memories) setMemories(saved.memories);
    if (typeof saved.memoryConsent === "boolean") setMemoryConsentState(saved.memoryConsent);
    if (saved.favourites) setMusic((m) => ({ ...m, favourites: saved.favourites || [] }));
    if (saved.playlists) setMusic((m) => ({ ...m, playlists: saved.playlists || m.playlists }));
    if (saved.user) setUser(saved.user);

    (async () => {
      try {
        await apiRequest<{ status: string }>("/api/health");
        setBackendOnline(true);
        if (getStoredToken()) {
          const me = await apiRequest<UserProfile>("/api/auth/me");
          setUser(me);
          if (me.companion_name) setBotNameState(me.companion_name);
          try {
            const memResp = await apiRequest<{ memory_consent_enabled: boolean; memories: MemoryItem[] }>("/api/memory");
            setMemoryConsentState(memResp.memory_consent_enabled);
            setMemories(memResp.memories);
          } catch {
            // ignore
          }
        }
      } catch {
        setBackendOnline(false);
      } finally {
        setAuthReady(true);
      }
    })();
  }, [applyTheme]);

  const login = useCallback(
    async (email: string, password: string) => {
      if (backendOnline) {
        const res = await apiRequest<{ access_token: string; refresh_token: string; user: UserProfile }>(
          "/api/auth/login",
          { method: "POST", body: JSON.stringify({ email, password }) }
        );
        setStoredTokens(res.access_token, res.refresh_token);
        setUser(res.user);
        if (res.user.companion_name) setBotNameState(res.user.companion_name);
        writeLocal({ user: res.user, botName: res.user.companion_name || botName });
        showToast(`Welcome back, ${res.user.preferred_name}!`);
      } else {
        const localUser: UserProfile = readLocal().user || {
          id: "local-user",
          email,
          username: email.split("@")[0],
          preferred_name: email.split("@")[0] || "Friend",
          onboarding_completed: true,
          companion_name: botName,
          primary_language: "en",
          theme,
          memory_consent_enabled: memoryConsent,
          voice_id: "coral",
        };
        setUser(localUser);
        writeLocal({ user: localUser });
        showToast(`Signed in locally as ${localUser.preferred_name}.`);
      }
    },
    [backendOnline, botName, memoryConsent, showToast, theme]
  );

  const register = useCallback(
    async (email: string, username: string, password: string, preferredName: string, companionName: string) => {
      if (backendOnline) {
        const res = await apiRequest<{ access_token: string; refresh_token: string; user: UserProfile }>(
          "/api/auth/register",
          {
            method: "POST",
            body: JSON.stringify({ email, username, password, preferred_name: preferredName, companion_name: companionName }),
          }
        );
        setStoredTokens(res.access_token, res.refresh_token);
        setUser(res.user);
        writeLocal({ user: res.user, botName: companionName });
      } else {
        const localUser: UserProfile = {
          id: `local-${Date.now()}`,
          email,
          username,
          preferred_name: preferredName,
          onboarding_completed: false,
          companion_name: companionName,
          primary_language: "en",
          theme,
          memory_consent_enabled: false,
          voice_id: "coral",
        };
        setUser(localUser);
        writeLocal({ user: localUser, botName: companionName });
      }
      setBotNameState(companionName);
      showToast(`Welcome to BuddyAI, ${preferredName}! ${companionName} is ready.`);
    },
    [backendOnline, showToast, theme]
  );

  const logout = useCallback(() => {
    clearStoredTokens();
    setUser(null);
    writeLocal({ user: null });
    showToast("Signed out.");
  }, [showToast]);

  const updateNames = useCallback(
    async (preferredName: string, companionName: string, nickname?: string) => {
      setBotNameState(companionName);
      setUser((prev) => {
        const next: UserProfile = {
          ...(prev || {
            id: "local-user",
            email: "guest@buddyai.app",
            username: "guest",
            onboarding_completed: true,
            primary_language: "en",
            theme,
            memory_consent_enabled: memoryConsent,
            voice_id: "coral",
          }),
          preferred_name: preferredName,
          nickname: nickname ?? prev?.nickname,
          companion_name: companionName,
        };
        writeLocal({ user: next, botName: companionName });
        return next;
      });
      if (backendOnline && getStoredToken()) {
        await apiRequest("/api/profile", {
          method: "PUT",
          body: JSON.stringify({ preferred_name: preferredName, companion_name: companionName, nickname }),
        }).catch(() => {});
      }
      showToast(`Updated! You're ${preferredName} and your bot is ${companionName}.`);
    },
    [backendOnline, memoryConsent, showToast, theme]
  );

  const completeOnboarding = useCallback(
    async (data: {
      preferred_name: string;
      nickname?: string;
      companion_name: string;
      bot_gender: BotGender;
      primary_language: string;
      voice_id: string;
      personality_preset: string;
      preferred_genres: string[];
      memory_consent_enabled: boolean;
      external_ai_disclosure_ack: boolean;
    }) => {
      setMemoryConsentState(data.memory_consent_enabled);
      setBotNameState(data.companion_name);
      setBotGenderState(data.bot_gender);
      const nextUser: UserProfile = {
        ...(user || { id: "local-user", email: "guest@buddyai.app", username: "guest", theme }),
        preferred_name: data.preferred_name,
        nickname: data.nickname,
        companion_name: data.companion_name,
        primary_language: data.primary_language,
        voice_id: data.voice_id,
        memory_consent_enabled: data.memory_consent_enabled,
        onboarding_completed: true,
      };
      setUser(nextUser);
      writeLocal({ user: nextUser, botName: data.companion_name, botGender: data.bot_gender, memoryConsent: data.memory_consent_enabled });

      if (data.memory_consent_enabled && memories.length === 0) {
        const seeded: MemoryItem[] = [
          { id: "mem-name", category: "name", key: "Preferred name", value: data.preferred_name, source: "onboarding", consent_granted: true, is_enabled: true },
          { id: "mem-buddy", category: "name", key: "Companion name", value: data.companion_name, source: "onboarding", consent_granted: true, is_enabled: true },
        ];
        setMemories(seeded);
        writeLocal({ memories: seeded });
      }

      if (backendOnline && getStoredToken()) {
        const { bot_gender: _ignored, ...apiPayload } = data;
        void _ignored;
        await apiRequest("/api/profile/onboarding", { method: "POST", body: JSON.stringify({ ...apiPayload, theme }) }).catch(() => {});
      }
    },
    [backendOnline, memories.length, theme, user]
  );

  const setMemoryConsent = useCallback(
    (enabled: boolean) => {
      setMemoryConsentState(enabled);
      writeLocal({ memoryConsent: enabled });
      if (backendOnline && getStoredToken()) {
        apiRequest("/api/profile/preferences", {
          method: "PUT",
          body: JSON.stringify({ memory_consent_enabled: enabled }),
        }).catch(() => {});
      }
    },
    [backendOnline]
  );

  const addMemory = useCallback(
    async (category: string, key: string, value: string, consentGranted: boolean) => {
      if (!consentGranted) {
        showToast("Explicit consent is required to save personal memory.");
        return;
      }
      const item: MemoryItem = {
        id: `mem-${Date.now()}`,
        category,
        key,
        value,
        source: "user_entered",
        consent_granted: true,
        is_enabled: true,
        updated_at: new Date().toISOString(),
      };
      if (backendOnline && getStoredToken()) {
        try {
          const res = await apiRequest<{ id: string }>("/api/memory", {
            method: "POST",
            body: JSON.stringify({ category, key, value, consent_granted: true }),
          });
          item.id = res.id;
        } catch {
          // keep local
        }
      }
      setMemories((prev) => {
        const next = [item, ...prev];
        writeLocal({ memories: next });
        return next;
      });
      showToast(`Remembered "${key}".`);
    },
    [backendOnline, showToast]
  );

  const toggleMemory = useCallback(
    async (id: string) => {
      setMemories((prev) => {
        const next = prev.map((m) => (m.id === id ? { ...m, is_enabled: !m.is_enabled } : m));
        const changed = next.find((m) => m.id === id);
        if (changed && backendOnline && getStoredToken()) {
          apiRequest(`/api/memory/${id}`, { method: "PUT", body: JSON.stringify({ is_enabled: changed.is_enabled }) }).catch(() => {});
        }
        writeLocal({ memories: next });
        return next;
      });
    },
    [backendOnline]
  );

  const deleteMemory = useCallback(
    async (id: string) => {
      if (backendOnline && getStoredToken()) {
        apiRequest(`/api/memory/${id}`, { method: "DELETE" }).catch(() => {});
      }
      setMemories((prev) => {
        const next = prev.filter((m) => m.id !== id);
        writeLocal({ memories: next });
        return next;
      });
      showToast("Memory deleted.");
    },
    [backendOnline, showToast]
  );

  const playTrack = useCallback(
    (track: MusicTrack) => {
      setMusic((prev) => ({
        ...prev,
        currentTrack: track,
        isPlaying: track.playable_in_app,
        recentlyPlayed: [track, ...prev.recentlyPlayed.filter((t) => t.id !== track.id)].slice(0, 10),
      }));
      if (track.playable_in_app && track.chord) {
        synthAudio.play(track.chord, track.bpm || 72, music.volume);
      } else {
        synthAudio.stop();
        showToast("External recommendation — open Spotify or YouTube Music to stream.");
      }
    },
    [music.volume, showToast]
  );

  const togglePlayPause = useCallback(() => {
    setMusic((prev) => {
      if (!prev.currentTrack || !prev.currentTrack.playable_in_app) return prev;
      if (prev.isPlaying) {
        synthAudio.stop();
        return { ...prev, isPlaying: false };
      } else {
        synthAudio.play(prev.currentTrack.chord || [220, 277.18, 329.63], prev.currentTrack.bpm || 72, prev.volume);
        return { ...prev, isPlaying: true };
      }
    });
  }, []);

  const playableList = LOCAL_MUSIC_TRACKS.filter((t) => t.playable_in_app);
  const nextTrack = useCallback(() => {
    const idx = playableList.findIndex((t) => t.id === music.currentTrack?.id);
    playTrack(playableList[(idx + 1) % playableList.length]);
  }, [music.currentTrack?.id, playTrack, playableList]);

  const prevTrack = useCallback(() => {
    const idx = playableList.findIndex((t) => t.id === music.currentTrack?.id);
    playTrack(playableList[(idx - 1 + playableList.length) % playableList.length]);
  }, [music.currentTrack?.id, playTrack, playableList]);

  const setVolume = useCallback((v: number) => {
    synthAudio.setVolume(v);
    setMusic((prev) => ({ ...prev, volume: v }));
  }, []);

  const toggleFavouriteTrack = useCallback((track: MusicTrack) => {
    setMusic((prev) => {
      const exists = prev.favourites.includes(track.id);
      const favs = exists ? prev.favourites.filter((id) => id !== track.id) : [...prev.favourites, track.id];
      writeLocal({ favourites: favs });
      return { ...prev, favourites: favs };
    });
  }, []);

  const createPlaylist = useCallback(
    (name: string, mood: string, tracks: MusicTrack[]) => {
      setMusic((prev) => {
        const pls = [{ id: `pl-${Date.now()}`, name, mood, tracks }, ...prev.playlists];
        writeLocal({ playlists: pls });
        return { ...prev, playlists: pls };
      });
      showToast(`Created playlist "${name}"`);
    },
    [showToast]
  );

  return (
    <AppContext.Provider
      value={{
        user,
        backendOnline,
        authReady,
        theme,
        toggleTheme,
        setTheme: applyTheme,
        botName,
        botGender,
        setBotGender,
        setBotName,
        memories,
        memoryConsent,
        setMemoryConsent,
        addMemory,
        toggleMemory,
        deleteMemory,
        login,
        register,
        logout,
        updateNames,
        completeOnboarding,
        music,
        playTrack,
        togglePlayPause,
        nextTrack,
        prevTrack,
        setVolume,
        toggleFavouriteTrack,
        createPlaylist,
        toast,
        showToast,
      }}
    >
      {children}
      {toast && (
        <div className="fixed bottom-24 left-1/2 z-[100] -translate-x-1/2 rounded-full border border-white/20 bg-slate-950/90 px-5 py-2.5 text-sm font-medium text-white shadow-aura backdrop-blur-xl">
          {toast}
        </div>
      )}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
