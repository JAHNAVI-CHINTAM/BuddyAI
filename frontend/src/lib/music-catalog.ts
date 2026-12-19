import type { MusicTrack } from "./types";

export const MOODS = [
  { id: "happy", label: "Happy", emoji: "✨", color: "from-amber-400 to-pink-500" },
  { id: "sad", label: "Sad", emoji: "🌧️", color: "from-sky-500 to-indigo-700" },
  { id: "heartbroken", label: "Heartbroken", emoji: "💔", color: "from-rose-600 to-purple-900" },
  { id: "romantic", label: "Romantic", emoji: "💗", color: "from-pink-400 to-rose-600" },
  { id: "relaxed", label: "Relaxed", emoji: "🍃", color: "from-emerald-400 to-teal-600" },
  { id: "stressed", label: "Stressed", emoji: "🫧", color: "from-cyan-400 to-blue-700" },
  { id: "angry", label: "Angry", emoji: "🔥", color: "from-orange-500 to-red-700" },
  { id: "motivated", label: "Motivated", emoji: "⚡", color: "from-violet-500 to-fuchsia-600" },
  { id: "lonely", label: "Lonely", emoji: "🌙", color: "from-indigo-500 to-slate-800" },
  { id: "nostalgic", label: "Nostalgic", emoji: "📼", color: "from-amber-500 to-rose-500" },
  { id: "energetic", label: "Energetic", emoji: "🪩", color: "from-fuchsia-500 to-amber-400" },
  { id: "sleepy", label: "Sleepy", emoji: "☁️", color: "from-indigo-400 to-purple-900" },
  { id: "confident", label: "Confident", emoji: "👑", color: "from-yellow-400 to-pink-600" },
  { id: "peaceful", label: "Peaceful", emoji: "🕊️", color: "from-teal-300 to-indigo-500" },
];

export const MUSIC_STYLES = [
  "Pop", "Indie", "Classical", "Romantic", "Hip-hop", "R&B",
  "Rock", "Jazz", "EDM", "Lo-fi", "Acoustic", "Devotional",
  "Instrumental", "Regional music",
];

export const LOCAL_MUSIC_TRACKS: MusicTrack[] = [
  { id: "synth-velvet-dawn", title: "Velvet Dawn (BuddyAI Soundscape)", artist: "BuddyAI Studio", mood: "peaceful", genre: "Instrumental", language: "Instrumental", bpm: 68, keyFreq: 220, chord: [220, 277.18, 329.63, 415.3], gradient: ["#0f766e", "#6366f1"], playable_in_app: true, provider: "buddyai_synth" },
  { id: "synth-rainy-lofi", title: "Midnight Window Lo-fi (Live Synth)", artist: "BuddyAI Studio", mood: "relaxed", genre: "Lo-fi", language: "Instrumental", bpm: 76, keyFreq: 196, chord: [196, 246.94, 293.66, 369.99], gradient: ["#312e81", "#ec4899"], playable_in_app: true, provider: "buddyai_synth" },
  { id: "synth-golden-hour", title: "Golden Hour Glow (Live Synth)", artist: "BuddyAI Studio", mood: "happy", genre: "Acoustic", language: "Instrumental", bpm: 108, keyFreq: 261.63, chord: [261.63, 329.63, 392.0, 493.88], gradient: ["#f59e0b", "#ec4899"], playable_in_app: true, provider: "buddyai_synth" },
  { id: "synth-study-drift", title: "Deep Focus Nebula (Live Synth)", artist: "BuddyAI Studio", mood: "motivated", genre: "EDM", language: "Instrumental", bpm: 96, keyFreq: 246.94, chord: [246.94, 311.13, 369.99, 440], gradient: ["#1d4ed8", "#06b6d4"], playable_in_app: true, provider: "buddyai_synth" },
  { id: "synth-sleep-clouds", title: "Soft Cloud Drift (Sleep Ambient)", artist: "BuddyAI Studio", mood: "sleepy", genre: "Classical", language: "Instrumental", bpm: 54, keyFreq: 174.61, chord: [174.61, 220, 261.63, 329.63], gradient: ["#1e1b4b", "#4c1d95"], playable_in_app: true, provider: "buddyai_synth" },
  { id: "synth-nostalgia-tape", title: "Polaroid Echoes (Live Synth)", artist: "BuddyAI Studio", mood: "nostalgic", genre: "Indie", language: "Instrumental", bpm: 82, keyFreq: 233.08, chord: [233.08, 293.66, 349.23, 440], gradient: ["#9d174d", "#f59e0b"], playable_in_app: true, provider: "buddyai_synth" },
  { id: "rec-telugu-peace-1", title: "Inkem Inkem Inkem Kaavaale", artist: "Sid Sriram", mood: "romantic", genre: "Regional music", language: "Telugu", gradient: ["#ec4899", "#8b5cf6"], playable_in_app: false, provider: "recommendation", spotify_search_url: "https://open.spotify.com/search/Inkem+Inkem+Sid+Sriram", youtube_music_url: "https://music.youtube.com/search?q=Inkem+Inkem+Sid+Sriram" },
  { id: "rec-telugu-peace-2", title: "Samajavaragamana", artist: "Sid Sriram", mood: "peaceful", genre: "Regional music", language: "Telugu", gradient: ["#0ea5e9", "#6366f1"], playable_in_app: false, provider: "recommendation", spotify_search_url: "https://open.spotify.com/search/Samajavaragamana+Sid+Sriram", youtube_music_url: "https://music.youtube.com/search?q=Samajavaragamana+Sid+Sriram" },
  { id: "rec-hindi-sad-1", title: "Tum Hi Ho", artist: "Arijit Singh", mood: "heartbroken", genre: "Romantic", language: "Hindi", gradient: ["#4c1d95", "#be123c"], playable_in_app: false, provider: "recommendation", spotify_search_url: "https://open.spotify.com/search/Tum+Hi+Ho+Arijit+Singh", youtube_music_url: "https://music.youtube.com/search?q=Tum+Hi+Ho+Arijit+Singh" },
  { id: "rec-hindi-happy-1", title: "Ilahi", artist: "Arijit Singh", mood: "happy", genre: "Indie", language: "Hindi", gradient: ["#f59e0b", "#10b981"], playable_in_app: false, provider: "recommendation", spotify_search_url: "https://open.spotify.com/search/Ilahi+Arijit+Singh", youtube_music_url: "https://music.youtube.com/search?q=Ilahi+Arijit+Singh" },
  { id: "rec-hindi-calm-1", title: "Iktara", artist: "Kavita Seth & Amit Trivedi", mood: "peaceful", genre: "Acoustic", language: "Hindi", gradient: ["#0f766e", "#f59e0b"], playable_in_app: false, provider: "recommendation", spotify_search_url: "https://open.spotify.com/search/Iktara+Amit+Trivedi", youtube_music_url: "https://music.youtube.com/search?q=Iktara+Amit+Trivedi" },
  { id: "rec-tamil-rom-1", title: "Vaseegara", artist: "Bombay Jayashri", mood: "romantic", genre: "Classical", language: "Tamil", gradient: ["#7c3aed", "#ec4899"], playable_in_app: false, provider: "recommendation", spotify_search_url: "https://open.spotify.com/search/Vaseegara+Bombay+Jayashri", youtube_music_url: "https://music.youtube.com/search?q=Vaseegara+Bombay+Jayashri" },
  { id: "rec-en-conf-1", title: "Levitating", artist: "Dua Lipa", mood: "confident", genre: "Pop", language: "English", gradient: ["#db2777", "#6366f1"], playable_in_app: false, provider: "recommendation", spotify_search_url: "https://open.spotify.com/search/Levitating+Dua+Lipa", youtube_music_url: "https://music.youtube.com/search?q=Levitating+Dua+Lipa" },
  { id: "rec-en-energy-1", title: "Blinding Lights", artist: "The Weeknd", mood: "energetic", genre: "Pop", language: "English", gradient: ["#dc2626", "#f59e0b"], playable_in_app: false, provider: "recommendation", spotify_search_url: "https://open.spotify.com/search/Blinding+Lights+The+Weeknd", youtube_music_url: "https://music.youtube.com/search?q=Blinding+Lights+The+Weeknd" },
  { id: "rec-en-sad-1", title: "Fix You", artist: "Coldplay", mood: "sad", genre: "Rock", language: "English", gradient: ["#1e3a8a", "#475569"], playable_in_app: false, provider: "recommendation", spotify_search_url: "https://open.spotify.com/search/Fix+You+Coldplay", youtube_music_url: "https://music.youtube.com/search?q=Fix+You+Coldplay" },
  { id: "rec-en-stressed-1", title: "Weightless", artist: "Marconi Union", mood: "stressed", genre: "Instrumental", language: "English", gradient: ["#0891b2", "#1e1b4b"], playable_in_app: false, provider: "recommendation", spotify_search_url: "https://open.spotify.com/search/Weightless+Marconi+Union", youtube_music_url: "https://music.youtube.com/search?q=Weightless+Marconi+Union" },
  { id: "rec-en-angry-1", title: "Believer", artist: "Imagine Dragons", mood: "angry", genre: "Rock", language: "English", gradient: ["#991b1b", "#18181b"], playable_in_app: false, provider: "recommendation", spotify_search_url: "https://open.spotify.com/search/Believer+Imagine+Dragons", youtube_music_url: "https://music.youtube.com/search?q=Believer+Imagine+Dragons" },
  { id: "rec-en-lonely-1", title: "Night Changes", artist: "One Direction", mood: "lonely", genre: "Indie", language: "English", gradient: ["#312e81", "#1e293b"], playable_in_app: false, provider: "recommendation", spotify_search_url: "https://open.spotify.com/search/Night+Changes+One+Direction", youtube_music_url: "https://music.youtube.com/search?q=Night+Changes+One+Direction" },
  { id: "rec-ko-happy-1", title: "Dynamite", artist: "BTS", mood: "happy", genre: "Pop", language: "Korean", gradient: ["#f472b6", "#fbbf24"], playable_in_app: false, provider: "recommendation", spotify_search_url: "https://open.spotify.com/search/Dynamite+BTS", youtube_music_url: "https://music.youtube.com/search?q=Dynamite+BTS" },
];
