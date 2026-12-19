"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, Heart, Music2, Pause, Play, SkipBack, SkipForward, Volume2 } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useApp } from "@/lib/app-context";
import { LOCAL_MUSIC_TRACKS } from "@/lib/music-catalog";

export default function MusicPlayerPage() {
  const { music, playTrack, togglePlayPause, nextTrack, prevTrack, setVolume, toggleFavouriteTrack } = useApp();
  const track = music.currentTrack || LOCAL_MUSIC_TRACKS[0];
  const isFav = music.favourites.includes(track.id);
  const playableQueue = LOCAL_MUSIC_TRACKS.filter((t) => t.playable_in_app);

  return (
    <AppShell>
      <div className="mx-auto max-w-4xl space-y-6">
        <Link href="/music" className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Back to Discovery
        </Link>

        <div className="grid gap-6 md:grid-cols-12 items-center">
          {/* Album Art & Controls */}
          <div className="md:col-span-7 glass-panel rounded-[2rem] p-7 space-y-6">
            <div
              className="aspect-square max-w-xs mx-auto rounded-3xl shadow-aura flex items-center justify-center text-white relative overflow-hidden"
              style={{ background: `linear-gradient(135deg, ${track.gradient[0]}, ${track.gradient[1]})` }}
            >
              <Music2 className={`h-24 w-24 ${music.isPlaying ? "animate-pulse" : "opacity-80"}`} />
              <span className="absolute bottom-3 rounded-full bg-black/40 px-3 py-1 text-[10px] font-bold uppercase tracking-wider backdrop-blur-sm">
                {track.playable_in_app ? "Live In-App Ambient Synth" : "Authorized External Discovery"}
              </span>
            </div>

            <div className="text-center space-y-1">
              <h1 className="font-display text-2xl font-bold">{track.title}</h1>
              <p className="text-sm text-muted">
                {track.artist} • <span className="capitalize">{track.mood}</span>
              </p>
            </div>

            <div className="flex items-center justify-center gap-4">
              <button onClick={prevTrack} aria-label="Previous" className="flex h-11 w-11 items-center justify-center rounded-full glass-panel hover:bg-white/10">
                <SkipBack className="h-5 w-5" />
              </button>
              <button
                onClick={() => (music.currentTrack?.id === track.id ? togglePlayPause() : playTrack(track))}
                aria-label="Play or pause"
                className="btn-primary flex h-16 w-16 items-center justify-center rounded-full"
              >
                {music.isPlaying && music.currentTrack?.id === track.id ? <Pause className="h-7 w-7" /> : <Play className="h-7 w-7 ml-0.5" />}
              </button>
              <button onClick={nextTrack} aria-label="Next" className="flex h-11 w-11 items-center justify-center rounded-full glass-panel hover:bg-white/10">
                <SkipForward className="h-5 w-5" />
              </button>
              <button onClick={() => toggleFavouriteTrack(track)} aria-label="Favourite" className="flex h-11 w-11 items-center justify-center rounded-full glass-panel">
                <Heart className={`h-5 w-5 ${isFav ? "fill-pink-400 text-pink-400" : "text-muted"}`} />
              </button>
            </div>

            <div className="flex items-center gap-3 max-w-xs mx-auto">
              <Volume2 className="h-4 w-4 text-muted" />
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={music.volume}
                onChange={(e) => setVolume(parseFloat(e.target.value))}
                className="flex-1 accent-pink-500 h-1.5"
              />
            </div>
          </div>

          {/* Live Playable Queue & Recently Played */}
          <div className="md:col-span-5 glass-panel rounded-3xl p-5 space-y-4">
            <h2 className="font-display text-lg font-bold">In-App Live Soundscapes</h2>
            <div className="space-y-2">
              {playableQueue.map((item) => (
                <button
                  key={item.id}
                  onClick={() => playTrack(item)}
                  className={`w-full flex items-center gap-3 rounded-2xl p-2.5 text-left transition ${
                    track.id === item.id ? "bg-pink-500/20 border border-pink-500/40" : "bg-black/5 dark:bg-white/5 hover:bg-white/10"
                  }`}
                >
                  <span className="h-10 w-10 rounded-xl shrink-0" style={{ background: `linear-gradient(135deg, ${item.gradient[0]}, ${item.gradient[1]})` }} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-bold">{item.title}</div>
                    <div className="text-[11px] text-muted capitalize">{item.mood} • {item.genre}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
