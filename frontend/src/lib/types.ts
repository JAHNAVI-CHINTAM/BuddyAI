export type BotGender = "female" | "male";

export interface UserProfile {
  id: string;
  email: string;
  username: string;
  preferred_name: string;
  nickname?: string | null;
  profile_picture_url?: string | null;
  onboarding_completed: boolean;
  companion_name: string;
  primary_language: string;
  theme: "light" | "dark" | "system";
  memory_consent_enabled: boolean;
  voice_id: string;
}

export interface MemoryItem {
  id: string;
  category: string;
  key: string;
  value: string;
  source: string;
  consent_granted: boolean;
  is_enabled: boolean;
  updated_at?: string;
}

export interface MusicTrack {
  id: string;
  title: string;
  artist: string;
  mood: string;
  genre: string;
  language: string;
  bpm?: number;
  keyFreq?: number;
  chord?: number[];
  gradient: [string, string];
  playable_in_app: boolean;
  provider: string;
  spotify_search_url?: string;
  youtube_music_url?: string;
}
