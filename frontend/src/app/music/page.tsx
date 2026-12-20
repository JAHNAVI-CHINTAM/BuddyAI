"use client";

import React, { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ExternalLink, Heart, ListMusic, Music2, Pause, Play, Plus, Sparkles, Trash2 } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useApp } from "@/lib/app-context";
import { LOCAL_MUSIC_TRACKS, MOODS, MUSIC_STYLES } from "@/lib/music-catalog";

function MusicDiscoveryInner() {
  const params = useSearchParams();
  const initialMood = params.get("mood") || "all";

  const { music, playTrack, togglePlayPause, toggleFavouriteTrack, createPlaylist, deletePlaylist, buddy } = useApp();
  const [mood, setMood] = useState(initialMood);
  const [language, setLanguage] = useState("all");
  const [genre, setGenre] = useState("all");
  const [tab, setTab] = useState<"discover" | "favourites" | "recent">("discover");
  const [playlistName, setPlaylistName] = useState("");

  const filtered = useMemo(() => {
    const base =
      tab === "favourites"
        ? LOCAL_MUSIC_TRACKS.filter((t) => music.favourites.includes(t.id))
        : tab === "recent"
        ? music.recentlyPlayed
        : LOCAL_MUSIC_TRACKS;
    return base.filter((t) => {
      if (tab === "discover") {
        if (mood !== "all" && t.mood !== mood) return false;
        if (language !== "all" && t.language !== language) return false;
        if (genre !== "all" && t.genre !== genre) return false;
      }
      return true;
    });
  }, [tab, mood, language, genre, music.favourites, music.recentlyPlayed]);

  return (
    <AppShell>
      <div className="space-y-7">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-400/30 bg-violet-500/10 px-3 py-1 text-xs font-semibold text-violet-300">
              <Music2 className="h-3.5 w-3.5 text-teal-300" /> Mood-Based Music Lounge
            </span>
            <h1 className="mt-2 font-display text-4xl font-bold tracking-tight">
              Soundtracks for your <span className="text-gradient">mood</span>.
            </h1>
            <p className="mt-1 text-xs text-muted max-w-xl">
              {buddy.name} never guesses your mood from voice pitch. Tracks marked{" "}
              <strong className="text-teal-300">Playable In-App</strong> are original Web Audio ambient soundscapes;
              external tracks open directly in Spotify or YouTube Music.
            </p>
          </div>
          <Link href="/music/player" className="btn-primary rounded-full px-5 py-2.5 text-sm font-semibold self-start">
            Open Music Player →
          </Link>
        </div>

        {/* View Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-full glass-panel p-1 text-xs font-semibold">
            {([["discover", "Discover"], ["favourites", `Favourites (${music.favourites.length})`], ["recent", `Recently Played (${music.recentlyPlayed.length})`]] as const).map(([id, lbl]) => (
              <button key={id} onClick={() => setTab(id)} className={`rounded-full px-4 py-1.5 transition ${tab === id ? "bg-gradient-to-r from-violet-600 to-teal-500 text-white" : "text-muted hover:text-foreground"}`}>
                {lbl}
              </button>
            ))}
          </div>
          {tab === "discover" && (
            <div className="flex flex-wrap items-center gap-2">
              <select value={language} onChange={(e) => setLanguage(e.target.value)} className="rounded-full border border-violet-300/15 bg-surface-elevated px-4 py-2 text-xs font-semibold outline-none">
                <option value="all">All Languages</option>
                {["English", "Telugu", "Hindi", "Tamil", "Korean", "Instrumental"].map((l) => <option key={l} value={l}>{l}</option>)}
              </select>
              <select value={genre} onChange={(e) => setGenre(e.target.value)} className="rounded-full border border-violet-300/15 bg-surface-elevated px-4 py-2 text-xs font-semibold outline-none">
                <option value="all">All 14 Styles</option>
                {MUSIC_STYLES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          )}
        </div>

        {/* 14 Moods Selector */}
        {tab === "discover" && (
          <div className="flex flex-wrap gap-2">
            <button onClick={() => setMood("all")} className={`rounded-full px-4 py-2 text-xs font-semibold transition ${mood === "all" ? "bg-gradient-to-r from-violet-600 to-teal-500 text-white" : "glass-panel text-muted hover:text-foreground"}`}>
              All Moods
            </button>
            {MOODS.map((m) => (
              <button key={m.id} onClick={() => setMood(m.id)} className={`rounded-full px-4 py-2 text-xs font-semibold transition ${mood === m.id ? "bg-gradient-to-r from-violet-600 to-teal-500 text-white shadow-md" : "glass-panel text-muted hover:text-foreground"}`}>
                {m.emoji} {m.label}
              </button>
            ))}
          </div>
        )}

        {/* Tracks Grid */}
        {filtered.length === 0 ? (
          <div className="glass-panel rounded-3xl p-10 text-center text-sm text-muted">
            No tracks here yet — try switching moods or tapping the heart on songs you love.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((track) => {
              const active = music.currentTrack?.id === track.id;
              const fav = music.favourites.includes(track.id);
              return (
                <div key={track.id} className="glass-panel glass-panel-hover rounded-3xl p-4 space-y-3">
                  <div
                    className="h-28 rounded-2xl p-3 flex flex-col justify-between text-white shadow-inner"
                    style={{ background: `linear-gradient(135deg, ${track.gradient[0]}, ${track.gradient[1]})` }}
                  >
                    <div className="flex items-center justify-between">
                      <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider backdrop-blur-md ${track.playable_in_app ? "bg-teal-500/85" : "bg-black/45"}`}>
                        {track.playable_in_app ? "Playable In-App" : "External Link"}
                      </span>
                      <button onClick={() => toggleFavouriteTrack(track)} aria-label="Favourite track" className="rounded-full bg-black/30 p-1.5 backdrop-blur-sm">
                        <Heart className={`h-3.5 w-3.5 ${fav ? "fill-violet-300 text-violet-300" : "text-white"}`} />
                      </button>
                    </div>
                    <div className="text-[11px] font-semibold opacity-95 capitalize">
                      {track.mood} • {track.genre} • {track.language}
                    </div>
                  </div>
                  <div>
                    <h3 className="font-display text-base font-bold leading-snug">{track.title}</h3>
                    <p className="text-xs text-muted">{track.artist}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {track.playable_in_app ? (
                      <button onClick={() => (active ? togglePlayPause() : playTrack(track))} className="btn-primary flex-1 inline-flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-semibold">
                        {active && music.isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                        {active && music.isPlaying ? "Pause" : "Play Live"}
                      </button>
                    ) : (
                      <>
                        {track.spotify_search_url && (
                          <a href={track.spotify_search_url} target="_blank" rel="noreferrer" className="flex-1 inline-flex items-center justify-center gap-1 rounded-full bg-teal-500/15 py-2 text-[11px] font-semibold text-teal-300 hover:bg-teal-500/25">
                            Spotify <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                        {track.youtube_music_url && (
                          <a href={track.youtube_music_url} target="_blank" rel="noreferrer" className="flex-1 inline-flex items-center justify-center gap-1 rounded-full bg-violet-500/15 py-2 text-[11px] font-semibold text-violet-300 hover:bg-violet-500/25">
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
        )}

        {/* Playlists */}
        <div className="glass-panel rounded-3xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-xl font-bold flex items-center gap-2">
              <ListMusic className="h-5 w-5 text-violet-300" /> Saved Playlists
            </h2>
            <div className="flex gap-2">
              <input value={playlistName} onChange={(e) => setPlaylistName(e.target.value)} placeholder="New playlist name..." className="rounded-full border border-violet-300/15 bg-black/15 px-4 py-1.5 text-xs outline-none" />
              <button
                onClick={() => {
                  if (!playlistName.trim()) return;
                  createPlaylist(playlistName.trim(), mood === "all" ? "peaceful" : mood, filtered.slice(0, 6));
                  setPlaylistName("");
                }}
                className="btn-primary inline-flex items-center gap-1 rounded-full px-4 py-1.5 text-xs font-semibold"
              >
                <Plus className="h-3.5 w-3.5" /> Save List
              </button>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {music.playlists.map((pl) => (
              <div key={pl.id} className="rounded-2xl bg-white/[0.04] p-4 border border-violet-300/10 flex items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-teal-300" />
                    <h3 className="font-semibold text-sm">{pl.name}</h3>
                  </div>
                  <p className="text-[11px] text-muted mt-1 capitalize">{pl.mood} • {pl.tracks.length} tracks</p>
                </div>
                <button onClick={() => deletePlaylist(pl.id)} aria-label="Delete playlist" className="text-muted hover:text-rose-400 p-1.5">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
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
