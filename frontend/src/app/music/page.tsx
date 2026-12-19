"use client";

import React, { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ExternalLink, Heart, ListMusic, Music2, Pause, Play, Plus, Sparkles } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useApp } from "@/lib/app-context";
import { LOCAL_MUSIC_TRACKS, MOODS, MUSIC_STYLES } from "@/lib/music-catalog";

function MusicDiscoveryInner() {
  const params = useSearchParams();
  const initialMood = params.get("mood") || "all";

  const { music, playTrack, togglePlayPause, toggleFavouriteTrack, createPlaylist, buddy } = useApp();
  const [mood, setMood] = useState(initialMood);
  const [language, setLanguage] = useState("all");
  const [genre, setGenre] = useState("all");
  const [playlistName, setPlaylistName] = useState("");

  const filtered = useMemo(() => {
    return LOCAL_MUSIC_TRACKS.filter((t) => {
      if (mood !== "all" && t.mood !== mood) return false;
      if (language !== "all" && t.language !== language) return false;
      if (genre !== "all" && t.genre !== genre) return false;
      return true;
    });
  }, [mood, language, genre]);

  return (
    <AppShell>
      <div className="space-y-7">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-400">
              <Music2 className="h-3.5 w-3.5" /> Mood-Based Music Discovery
            </span>
            <h1 className="mt-2 font-display text-4xl font-bold tracking-tight">
              Soundtracks for how you <span className="text-gradient">actually feel</span>.
            </h1>
            <p className="mt-1 text-xs text-muted max-w-xl">
              {buddy.name} never assumes your mood from voice pitch — pick a mood below or tell your buddy naturally.
              In-app ambient soundscapes play live via Web Audio; commercial tracks open in Spotify or YouTube Music.
            </p>
          </div>
          <Link href="/music/player" className="btn-primary rounded-full px-5 py-2.5 text-sm font-semibold self-start">
            Open Music Player →
          </Link>
        </div>

        {/* 14 Moods Selector */}
        <div className="space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-muted">How are you feeling?</p>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setMood("all")}
              className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                mood === "all" ? "bg-gradient-to-r from-pink-500 to-violet-600 text-white" : "glass-panel text-muted hover:text-foreground"
              }`}
            >
              All Moods
            </button>
            {MOODS.map((m) => (
              <button
                key={m.id}
                onClick={() => setMood(m.id)}
                className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                  mood === m.id ? `bg-gradient-to-r ${m.color} text-white shadow-md` : "glass-panel text-muted hover:text-foreground"
                }`}
              >
                {m.emoji} {m.label}
              </button>
            ))}
          </div>
        </div>

        {/* Language & Style Filters */}
        <div className="flex flex-wrap items-center gap-3">
          <select value={language} onChange={(e) => setLanguage(e.target.value)} className="rounded-full border border-white/15 bg-surface-elevated px-4 py-2 text-xs font-semibold outline-none">
            <option value="all">All Languages</option>
            {["English", "Telugu", "Hindi", "Tamil", "Korean", "Instrumental"].map((l) => (
              <option key={l} value={l}>{l}</option>
            ))}
          </select>
          <select value={genre} onChange={(e) => setGenre(e.target.value)} className="rounded-full border border-white/15 bg-surface-elevated px-4 py-2 text-xs font-semibold outline-none">
            <option value="all">All 14 Styles</option>
            {MUSIC_STYLES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>

        {/* Tracks Grid */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((track) => {
            const active = music.currentTrack?.id === track.id;
            const fav = music.favourites.includes(track.id);
            return (
              <div key={track.id} className="glass-panel rounded-3xl p-4 space-y-3 hover:-translate-y-0.5 transition">
                <div
                  className="h-28 rounded-2xl p-3 flex flex-col justify-between text-white shadow-inner"
                  style={{ background: `linear-gradient(135deg, ${track.gradient[0]}, ${track.gradient[1]})` }}
                >
                  <div className="flex items-center justify-between">
                    <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider backdrop-blur-md ${track.playable_in_app ? "bg-emerald-500/80" : "bg-black/45"}`}>
                      {track.playable_in_app ? "Playable In-App" : "External Discovery"}
                    </span>
                    <button onClick={() => toggleFavouriteTrack(track)} aria-label="Favourite track" className="rounded-full bg-black/30 p-1.5 backdrop-blur-sm">
                      <Heart className={`h-3.5 w-3.5 ${fav ? "fill-pink-400 text-pink-400" : "text-white"}`} />
                    </button>
                  </div>
                  <div className="text-[11px] font-semibold opacity-90 capitalize">
                    {track.mood} • {track.genre} • {track.language}
                  </div>
                </div>

                <div>
                  <h3 className="font-display text-base font-bold leading-snug">{track.title}</h3>
                  <p className="text-xs text-muted">{track.artist}</p>
                </div>

                <div className="flex items-center gap-2">
                  {track.playable_in_app ? (
                    <button
                      onClick={() => (active ? togglePlayPause() : playTrack(track))}
                      className="btn-primary flex-1 inline-flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-semibold"
                    >
                      {active && music.isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                      {active && music.isPlaying ? "Pause" : "Play Live"}
                    </button>
                  ) : (
                    <>
                      {track.spotify_search_url && (
                        <a href={track.spotify_search_url} target="_blank" rel="noreferrer" className="flex-1 inline-flex items-center justify-center gap-1 rounded-full bg-emerald-500/15 py-2 text-[11px] font-semibold text-emerald-400 hover:bg-emerald-500/25">
                          Spotify <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                      {track.youtube_music_url && (
                        <a href={track.youtube_music_url} target="_blank" rel="noreferrer" className="flex-1 inline-flex items-center justify-center gap-1 rounded-full bg-rose-500/15 py-2 text-[11px] font-semibold text-rose-400 hover:bg-rose-500/25">
                          YT Music <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Playlist Creator */}
        <div className="glass-panel rounded-3xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-xl font-bold flex items-center gap-2">
              <ListMusic className="h-5 w-5 text-pink-400" /> Your Mood Playlists
            </h2>
            <div className="flex gap-2">
              <input value={playlistName} onChange={(e) => setPlaylistName(e.target.value)} placeholder="New playlist name..." className="rounded-full border border-white/15 bg-black/5 dark:bg-white/5 px-4 py-1.5 text-xs outline-none" />
              <button
                onClick={() => {
                  if (!playlistName.trim()) return;
                  createPlaylist(playlistName.trim(), mood === "all" ? "peaceful" : mood, filtered.slice(0, 5));
                  setPlaylistName("");
                }}
                className="btn-primary inline-flex items-center gap-1 rounded-full px-4 py-1.5 text-xs font-semibold"
              >
                <Plus className="h-3.5 w-3.5" /> Save Filter
              </button>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {music.playlists.map((pl) => (
              <div key={pl.id} className="rounded-2xl bg-black/5 dark:bg-white/5 p-4 border border-white/10">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-amber-400" />
                  <h3 className="font-semibold text-sm">{pl.name}</h3>
                </div>
                <p className="text-[11px] text-muted mt-1 capitalize">
                  {pl.mood} • {pl.tracks.length} tracks
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AppShell>
  );
}

export default function MusicPage() {
  return (
    <Suspense fallback={<div className="min-h-screen aura-bg flex items-center justify-center text-sm text-muted">Loading Music Lounge...</div>}>
      <MusicDiscoveryInner />
    </Suspense>
  );
}
