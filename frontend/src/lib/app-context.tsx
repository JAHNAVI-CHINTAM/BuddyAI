"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { apiRequest, clearStoredTokens, getStoredToken, setStoredTokens } from "./api";
import { DEFAULT_AVATAR, DEFAULT_BUDDY } from "./avatar-defaults";
import { LOCAL_MUSIC_TRACKS } from "./music-catalog";
import { synthAudio } from "./synth-audio";
import type {
  CharacterData,
  MemoryItem,
  MusicTrack,
  SavedOutfitDTO,
  UserProfile,
} from "./types";

export interface SavedAppearance {
  id: string;
  role: "avatar" | "buddy";
  label: string;
  snapshot: CharacterData;
  created_at: string;
}

export interface GameHistoryEntry {
  id: string;
  game_id: string;
  game_name: string;
  mode: "ai" | "local" | "online";
  result: "win" | "loss" | "draw";
  score: number;
  opponent: string;
  played_at: string;
}

export interface CompanionPersona {
  personality_preset: string;
  voice_id: string;
  humor_level: number;
  warmth_level: number;
  sarcasm_level: number;
  teasing_enabled: boolean;
  preferred_genres: string[];
}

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
  avatar: CharacterData;
  buddy: CharacterData;
  updateAvatar: (patch: Partial<CharacterData>) => void;
  updateBuddy: (patch: Partial<CharacterData>) => void;
  savedAppearances: SavedAppearance[];
  saveAppearance: (role: "avatar" | "buddy", label: string) => Promise<void>;
  applyAppearance: (id: string) => void;
  deleteAppearance: (id: string) => void;
  savedOutfits: SavedOutfitDTO[];
  saveOutfit: (name: string, role: "avatar" | "buddy" | "both", aesthetic: string, snapshot: CharacterData["outfit_params"]) => Promise<void>;
  deleteOutfit: (id: string) => Promise<void>;
  persona: CompanionPersona;
  updatePersona: (patch: Partial<CompanionPersona>) => void;
  gameHistory: GameHistoryEntry[];
  recordGameResult: (entry: Omit<GameHistoryEntry, "id" | "played_at">) => void;
  memories: MemoryItem[];
  memoryConsent: boolean;
  setMemoryConsent: (enabled: boolean) => void;
  addMemory: (category: string, key: string, value: string, consentGranted: boolean) => Promise<void>;
  updateMemoryItem: (id: string, key: string, value: string) => Promise<void>;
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
  deletePlaylist: (id: string) => void;
  toast: string | null;
  showToast: (msg: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);
const LS_KEY = "buddyai_universe_v4";

const DEFAULT_PERSONA: CompanionPersona = {
  personality_preset: "best_friend",
  voice_id: "coral",
  humor_level: 0.75,
  warmth_level: 0.85,
  sarcasm_level: 0.35,
  teasing_enabled: true,
  preferred_genres: ["Pop", "Indie", "Lo-fi"],
};

interface LocalPersisted {
  user: UserProfile | null;
  avatar: CharacterData;
  buddy: CharacterData;
  savedAppearances: SavedAppearance[];
  savedOutfits: SavedOutfitDTO[];
  persona: CompanionPersona;
  gameHistory: GameHistoryEntry[];
  memories: MemoryItem[];
  memoryConsent: boolean;
  favourites: string[];
  recentlyPlayed: MusicTrack[];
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
  const [avatar, setAvatar] = useState<CharacterData>(DEFAULT_AVATAR);
  const [buddy, setBuddy] = useState<CharacterData>(DEFAULT_BUDDY);
  const [savedAppearances, setSavedAppearances] = useState<SavedAppearance[]>([]);
  const [savedOutfits, setSavedOutfits] = useState<SavedOutfitDTO[]>([]);
  const [persona, setPersona] = useState<CompanionPersona>(DEFAULT_PERSONA);
  const [gameHistory, setGameHistory] = useState<GameHistoryEntry[]>([]);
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
        name: "Lavender Night Vibes",
        mood: "peaceful",
        tracks: LOCAL_MUSIC_TRACKS.filter((t) => ["peaceful", "relaxed", "sleepy"].includes(t.mood)).slice(0, 4),
      },
      {
        id: "pl-focus",
        name: "Midnight Studio Focus",
        mood: "motivated",
        tracks: LOCAL_MUSIC_TRACKS.filter((t) => ["motivated", "relaxed", "nostalgic"].includes(t.mood)).slice(0, 4),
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

  useEffect(() => {
    const saved = readLocal();
    applyTheme(saved.theme || "dark");
    if (saved.avatar) setAvatar({ ...DEFAULT_AVATAR, ...saved.avatar, external_glb_url: saved.avatar.external_glb_url || DEFAULT_AVATAR.external_glb_url });
    if (saved.buddy) setBuddy({ ...DEFAULT_BUDDY, ...saved.buddy, external_glb_url: saved.buddy.external_glb_url || DEFAULT_BUDDY.external_glb_url });
    if (saved.savedAppearances) setSavedAppearances(saved.savedAppearances);
    if (saved.savedOutfits) setSavedOutfits(saved.savedOutfits);
    if (saved.persona) setPersona({ ...DEFAULT_PERSONA, ...saved.persona });
    if (saved.gameHistory) setGameHistory(saved.gameHistory);
    if (saved.memories) setMemories(saved.memories);
    if (typeof saved.memoryConsent === "boolean") setMemoryConsentState(saved.memoryConsent);
    if (saved.favourites || saved.playlists || saved.recentlyPlayed) {
      setMusic((m) => ({
        ...m,
        favourites: saved.favourites || m.favourites,
        recentlyPlayed: saved.recentlyPlayed || m.recentlyPlayed,
        playlists: saved.playlists || m.playlists,
      }));
    }
    if (saved.user) setUser(saved.user);

    (async () => {
      try {
        await apiRequest<{ status: string }>("/api/health");
        setBackendOnline(true);
        if (getStoredToken()) {
          const me = await apiRequest<UserProfile>("/api/auth/me");
          setUser(me);
          try {
            const chars = await apiRequest<CharacterData[]>("/api/characters");
            const av = chars.find((c) => c.role === "avatar");
            const bd = chars.find((c) => c.role === "buddy");
            if (av) setAvatar({ ...DEFAULT_AVATAR, ...av, external_glb_url: av.external_glb_url || DEFAULT_AVATAR.external_glb_url });
            if (bd) setBuddy({ ...DEFAULT_BUDDY, ...bd, external_glb_url: bd.external_glb_url || DEFAULT_BUDDY.external_glb_url });
          } catch {
            // keep local defaults
          }
          try {
            const outfits = await apiRequest<SavedOutfitDTO[]>("/api/wardrobe/saved-outfits");
            setSavedOutfits(outfits);
          } catch {
            // ignore
          }
          try {
            const hist = await apiRequest<{ id: string; game_type: string; mode: "ai" | "local" | "online"; result: "win" | "loss" | "draw"; score: number; opponent_name: string; started_at: string }[]>("/api/games/history");
            if (Array.isArray(hist) && hist.length > 0) {
              setGameHistory(
                hist.map((h) => ({
                  id: h.id,
                  game_id: h.game_type,
                  game_name: h.game_type.replace(/-/g, " "),
                  mode: h.mode,
                  result: h.result,
                  score: h.score,
                  opponent: h.opponent_name,
                  played_at: h.started_at,
                }))
              );
            }
          } catch {
            // ignore
          }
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

  const updateAvatar = useCallback(
    (patch: Partial<CharacterData>) => {
      setAvatar((prev) => {
        const next: CharacterData = {
          ...prev,
          ...patch,
          face_params: { ...prev.face_params, ...(patch.face_params || {}) },
          body_params: { ...prev.body_params, ...(patch.body_params || {}) },
          hair_params: { ...prev.hair_params, ...(patch.hair_params || {}) },
          makeup_params: { ...prev.makeup_params, ...(patch.makeup_params || {}) },
          outfit_params: { ...prev.outfit_params, ...(patch.outfit_params || {}) },
          studio_tweaks: { ...(prev.studio_tweaks || {}), ...(patch.studio_tweaks || {}) },
        };
        writeLocal({ avatar: next });
        if (backendOnline && getStoredToken()) {
          apiRequest("/api/characters/avatar", { method: "PUT", body: JSON.stringify(patch) }).catch(() => {});
        }
        return next;
      });
    },
    [backendOnline]
  );

  const updateBuddy = useCallback(
    (patch: Partial<CharacterData>) => {
      setBuddy((prev) => {
        const next: CharacterData = {
          ...prev,
          ...patch,
          face_params: { ...prev.face_params, ...(patch.face_params || {}) },
          body_params: { ...prev.body_params, ...(patch.body_params || {}) },
          hair_params: { ...prev.hair_params, ...(patch.hair_params || {}) },
          makeup_params: { ...prev.makeup_params, ...(patch.makeup_params || {}) },
          outfit_params: { ...prev.outfit_params, ...(patch.outfit_params || {}) },
          studio_tweaks: { ...(prev.studio_tweaks || {}), ...(patch.studio_tweaks || {}) },
        };
        writeLocal({ buddy: next });
        if (backendOnline && getStoredToken()) {
          apiRequest("/api/characters/buddy", { method: "PUT", body: JSON.stringify(patch) }).catch(() => {});
        }
        return next;
      });
    },
    [backendOnline]
  );

  const saveAppearance = useCallback(
    async (role: "avatar" | "buddy", label: string) => {
      const snap = role === "avatar" ? avatar : buddy;
      const entry: SavedAppearance = {
        id: `look-${Date.now()}`,
        role,
        label: label.trim() || `${snap.name} Look`,
        snapshot: JSON.parse(JSON.stringify(snap)),
        created_at: new Date().toISOString(),
      };
      if (backendOnline && getStoredToken()) {
        apiRequest("/api/characters/presets", {
          method: "POST",
          body: JSON.stringify({ ...snap, role, name: entry.label }),
        }).catch(() => {});
      }
      setSavedAppearances((prev) => {
        const next = [entry, ...prev].slice(0, 18);
        writeLocal({ savedAppearances: next });
        return next;
      });
      showToast(`Saved appearance "${entry.label}"`);
    },
    [avatar, backendOnline, buddy, showToast]
  );

  const applyAppearance = useCallback(
    (id: string) => {
      const found = savedAppearances.find((a) => a.id === id);
      if (!found) return;
      if (found.role === "avatar") updateAvatar(found.snapshot);
      else updateBuddy(found.snapshot);
      showToast(`Loaded "${found.label}"!`);
    },
    [savedAppearances, showToast, updateAvatar, updateBuddy]
  );

  const deleteAppearance = useCallback((id: string) => {
    setSavedAppearances((prev) => {
      const next = prev.filter((a) => a.id !== id);
      writeLocal({ savedAppearances: next });
      return next;
    });
  }, []);

  const updatePersona = useCallback(
    (patch: Partial<CompanionPersona>) => {
      setPersona((prev) => {
        const next = { ...prev, ...patch };
        writeLocal({ persona: next });
        if (backendOnline && getStoredToken()) {
          apiRequest("/api/profile/companion", {
            method: "PUT",
            body: JSON.stringify({
              personality_preset: next.personality_preset,
              humor_level: next.humor_level,
              warmth_level: next.warmth_level,
              sarcasm_level: next.sarcasm_level,
              teasing_enabled: next.teasing_enabled,
            }),
          }).catch(() => {});
          if (patch.voice_id) {
            apiRequest("/api/profile/voice", {
              method: "PUT",
              body: JSON.stringify({ voice_id: patch.voice_id }),
            }).catch(() => {});
          }
          if (patch.preferred_genres) {
            apiRequest("/api/music/preferences", {
              method: "PUT",
              body: JSON.stringify({ preferred_genres: patch.preferred_genres }),
            }).catch(() => {});
          }
        }
        return next;
      });
    },
    [backendOnline]
  );

  const recordGameResult = useCallback(
    (entry: Omit<GameHistoryEntry, "id" | "played_at">) => {
      const full: GameHistoryEntry = {
        ...entry,
        id: `gm-${Date.now()}`,
        played_at: new Date().toISOString(),
      };
      setGameHistory((prev) => {
        const next = [full, ...prev].slice(0, 40);
        writeLocal({ gameHistory: next });
        return next;
      });
      if (backendOnline && getStoredToken()) {
        apiRequest("/api/games/sessions", {
          method: "POST",
          body: JSON.stringify({
            game_type: entry.game_id,
            mode: entry.mode,
            result: entry.result,
            score: entry.score,
            opponent_name: entry.opponent,
          }),
        }).catch(() => {});
      }
    },
    [backendOnline]
  );

  const login = useCallback(
    async (email: string, password: string) => {
      if (backendOnline) {
        const res = await apiRequest<{ access_token: string; refresh_token: string; user: UserProfile }>(
          "/api/auth/login",
          { method: "POST", body: JSON.stringify({ email, password }) }
        );
        setStoredTokens(res.access_token, res.refresh_token);
        setUser(res.user);
        writeLocal({ user: res.user });
        updateAvatar({ name: res.user.preferred_name });
        updateBuddy({ name: res.user.companion_name || "Nova" });
        showToast(`Welcome back, ${res.user.preferred_name}!`);
      } else {
        const localUser: UserProfile = readLocal().user || {
          id: "local-user",
          email,
          username: email.split("@")[0],
          preferred_name: email.split("@")[0] || "Friend",
          onboarding_completed: true,
          companion_name: buddy.name || "Nova",
          primary_language: "en",
          theme,
          memory_consent_enabled: memoryConsent,
          voice_id: persona.voice_id,
        };
        setUser(localUser);
        writeLocal({ user: localUser });
        showToast(`Signed in locally as ${localUser.preferred_name}.`);
      }
    },
    [backendOnline, buddy.name, memoryConsent, persona.voice_id, showToast, theme, updateAvatar, updateBuddy]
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
        writeLocal({ user: res.user });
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
          voice_id: persona.voice_id,
        };
        setUser(localUser);
        writeLocal({ user: localUser });
      }
      updateAvatar({ name: preferredName });
      updateBuddy({ name: companionName });
      showToast(`Welcome to BuddyAI, ${preferredName}! ${companionName} is ready.`);
    },
    [backendOnline, persona.voice_id, showToast, theme, updateAvatar, updateBuddy]
  );

  const logout = useCallback(() => {
    clearStoredTokens();
    setUser(null);
    writeLocal({ user: null });
    showToast("Signed out.");
  }, [showToast]);

  const updateNames = useCallback(
    async (preferredName: string, companionName: string, nickname?: string) => {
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
            voice_id: persona.voice_id,
          }),
          preferred_name: preferredName,
          nickname: nickname ?? prev?.nickname,
          companion_name: companionName,
        };
        writeLocal({ user: next });
        return next;
      });
      updateAvatar({ name: preferredName });
      updateBuddy({ name: companionName });
      if (backendOnline && getStoredToken()) {
        await apiRequest("/api/profile", {
          method: "PUT",
          body: JSON.stringify({ preferred_name: preferredName, companion_name: companionName, nickname }),
        }).catch(() => {});
      }
      showToast(`Updated! You're ${preferredName} and your buddy is ${companionName}.`);
    },
    [backendOnline, memoryConsent, persona.voice_id, showToast, theme, updateAvatar, updateBuddy]
  );

  const completeOnboarding = useCallback(
    async (data: {
      preferred_name: string;
      nickname?: string;
      companion_name: string;
      primary_language: string;
      voice_id: string;
      personality_preset: string;
      preferred_genres: string[];
      memory_consent_enabled: boolean;
      external_ai_disclosure_ack: boolean;
    }) => {
      setMemoryConsentState(data.memory_consent_enabled);
      updatePersona({
        voice_id: data.voice_id,
        personality_preset: data.personality_preset,
        preferred_genres: data.preferred_genres,
      });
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
      writeLocal({ user: nextUser, memoryConsent: data.memory_consent_enabled });
      updateAvatar({ name: data.preferred_name });
      updateBuddy({ name: data.companion_name });

      if (data.memory_consent_enabled && memories.length === 0) {
        const seeded: MemoryItem[] = [
          { id: "mem-name", category: "name", key: "Preferred name", value: data.preferred_name, source: "onboarding", consent_granted: true, is_enabled: true },
          { id: "mem-buddy", category: "name", key: "Companion name", value: data.companion_name, source: "onboarding", consent_granted: true, is_enabled: true },
        ];
        setMemories(seeded);
        writeLocal({ memories: seeded });
      }
      if (backendOnline && getStoredToken()) {
        await apiRequest("/api/profile/onboarding", { method: "POST", body: JSON.stringify({ ...data, theme }) }).catch(() => {});
      }
    },
    [backendOnline, memories.length, theme, updateAvatar, updateBuddy, updatePersona, user]
  );

  const saveOutfit = useCallback(
    async (name: string, role: "avatar" | "buddy" | "both", aesthetic: string, snapshot: CharacterData["outfit_params"]) => {
      const localItem: SavedOutfitDTO = {
        id: `outfit-${Date.now()}`,
        outfit_name: name,
        character_role: role,
        aesthetic,
        outfit_snapshot: snapshot,
        created_at: new Date().toISOString(),
      };
      if (backendOnline && getStoredToken()) {
        try {
          const res = await apiRequest<{ id: string }>("/api/wardrobe/saved-outfits", {
            method: "POST",
            body: JSON.stringify({ outfit_name: name, character_role: role, aesthetic, outfit_snapshot: snapshot }),
          });
          localItem.id = res.id;
        } catch {
          // keep local id
        }
      }
      setSavedOutfits((prev) => {
        const next = [localItem, ...prev];
        writeLocal({ savedOutfits: next });
        return next;
      });
      showToast(`Saved "${name}" to your wardrobe!`);
    },
    [backendOnline, showToast]
  );

  const deleteOutfit = useCallback(
    async (id: string) => {
      if (backendOnline && getStoredToken()) {
        apiRequest(`/api/wardrobe/saved-outfits/${id}`, { method: "DELETE" }).catch(() => {});
      }
      setSavedOutfits((prev) => {
        const next = prev.filter((o) => o.id !== id);
        writeLocal({ savedOutfits: next });
        return next;
      });
    },
    [backendOnline]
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

  const updateMemoryItem = useCallback(
    async (id: string, key: string, value: string) => {
      setMemories((prev) => {
        const next = prev.map((m) => (m.id === id ? { ...m, key, value, updated_at: new Date().toISOString() } : m));
        writeLocal({ memories: next });
        return next;
      });
      if (backendOnline && getStoredToken()) {
        apiRequest(`/api/memory/${id}`, { method: "PUT", body: JSON.stringify({ key, value }) }).catch(() => {});
      }
      showToast("Memory updated.");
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
      setMusic((prev) => {
        const recent = [track, ...prev.recentlyPlayed.filter((t) => t.id !== track.id)].slice(0, 12);
        writeLocal({ recentlyPlayed: recent });
        return { ...prev, currentTrack: track, isPlaying: track.playable_in_app, recentlyPlayed: recent };
      });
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
      }
      synthAudio.play(prev.currentTrack.chord || [220, 277.18, 329.63], prev.currentTrack.bpm || 72, prev.volume);
      return { ...prev, isPlaying: true };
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

  const deletePlaylist = useCallback((id: string) => {
    setMusic((prev) => {
      const pls = prev.playlists.filter((p) => p.id !== id);
      writeLocal({ playlists: pls });
      return { ...prev, playlists: pls };
    });
  }, []);

  return (
    <AppContext.Provider
      value={{
        user,
        backendOnline,
        authReady,
        theme,
        toggleTheme,
        setTheme: applyTheme,
        avatar,
        buddy,
        updateAvatar,
        updateBuddy,
        savedAppearances,
        saveAppearance,
        applyAppearance,
        deleteAppearance,
        savedOutfits,
        saveOutfit,
        deleteOutfit,
        persona,
        updatePersona,
        gameHistory,
        recordGameResult,
        memories,
        memoryConsent,
        setMemoryConsent,
        addMemory,
        updateMemoryItem,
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
        deletePlaylist,
        toast,
        showToast,
      }}
    >
      {children}
      {toast && (
        <div className="fixed bottom-24 left-1/2 z-[100] -translate-x-1/2 rounded-full border border-violet-300/25 bg-[#120e24]/95 px-5 py-2.5 text-sm font-medium text-white shadow-aura backdrop-blur-xl">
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
