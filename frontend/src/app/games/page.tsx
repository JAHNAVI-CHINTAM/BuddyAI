"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Copy, Gamepad2, KeyRound, Plus, Trophy, Users } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { apiRequest } from "@/lib/api";
import { useApp } from "@/lib/app-context";

const GAME_CATALOG = [
  { id: "connect-four", name: "Connect Four", category: "Board", emoji: "🔴", desc: "Drop tokens and connect four before your buddy." },
  { id: "tic-tac-toe", name: "Tic-Tac-Toe", category: "Board", emoji: "❌", desc: "Fast strategy showdown vs smart AI or friends." },
  { id: "chess", name: "Chess", category: "Board", emoji: "♟️", desc: "Classic 8×8 board with smooth touch controls." },
  { id: "ludo", name: "Ludo Star Race", category: "Board", emoji: "🎲", desc: "Roll the dice and race to the crown tile." },
  { id: "battleship", name: "Battleship Radar", category: "Board", emoji: "🚢", desc: "Hunt hidden ships across the radar grid." },
  { id: "colorcard", name: "ColorCard", category: "Card & Party", emoji: "🃏", desc: "Original UNO-style card game with SKIP & +2." },
  { id: "memory-match", name: "Memory Match", category: "Card & Party", emoji: "🧠", desc: "Flip cards and match pairs in fewest moves." },
  { id: "trivia", name: "Trivia Battles", category: "Card & Party", emoji: "🏆", desc: "Fast culture, fashion, science & music quiz." },
  { id: "would-you-rather", name: "Would You Rather", category: "Card & Party", emoji: "🤔", desc: "Playful dilemmas with your AI buddy's take." },
  { id: "truth-or-dare", name: "Truth or Dare", category: "Card & Party", emoji: "🔥", desc: "Harmless fun party prompts for friends." },
  { id: "word-chain", name: "Word Chain", category: "Word & Puzzle", emoji: "🔤", desc: "Chain words starting with the previous last letter." },
  { id: "word-scramble", name: "Word Scramble", category: "Word & Puzzle", emoji: "🔀", desc: "Unscramble fashion, music & lifestyle words." },
  { id: "riddles", name: "Riddles", category: "Word & Puzzle", emoji: "💡", desc: "Classic brain-teasers with revealable answers." },
  { id: "rock-paper-scissors", name: "Rock Paper Scissors", category: "Casual", emoji: "✂️", desc: "Best-of-five showdown against AI or friends." },
  { id: "reaction", name: "Reaction Challenge", category: "Casual", emoji: "⚡", desc: "Test your millisecond reflex speed." },
];

export default function GamesLobbyPage() {
  const router = useRouter();
  const { backendOnline, buddy, showToast } = useApp();
  const [category, setCategory] = useState("All");
  const [mode, setMode] = useState<"ai" | "local" | "online">("ai");
  const [roomInput, setRoomInput] = useState("");
  const [createdCode, setCreatedCode] = useState<string | null>(null);

  const filtered = category === "All" ? GAME_CATALOG : GAME_CATALOG.filter((g) => g.category === category);

  const createPrivateRoom = async (gameId: string) => {
    let code = Math.random().toString(36).substring(2, 8).toUpperCase();
    if (backendOnline) {
      try {
        const res = await apiRequest<{ room_code: string }>("/api/games/rooms", {
          method: "POST",
          body: JSON.stringify({ game_type: gameId, mode: "online", is_private: true }),
        });
        code = res.room_code;
      } catch {
        // use generated code
      }
    }
    setCreatedCode(code);
    showToast(`Private room created: ${code}`);
    router.push(`/games/${gameId}?mode=online&room=${code}`);
  };

  const joinRoom = () => {
    if (!roomInput.trim()) return;
    router.push(`/games/tic-tac-toe?mode=online&room=${roomInput.trim().toUpperCase()}`);
  };

  return (
    <AppShell>
      <div className="space-y-7">
        {/* Hero */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-500/15 px-3 py-1 text-xs font-semibold text-cyan-400">
              <Gamepad2 className="h-3.5 w-3.5" /> Playable Multiplayer World
            </span>
            <h1 className="mt-2 font-display text-4xl font-bold tracking-tight">
              Game Lounge with <span className="text-gradient">{buddy.name}</span> &amp; Friends
            </h1>
          </div>

          {/* Join Private Room Code */}
          <div className="glass-panel rounded-full p-1.5 flex items-center gap-2 max-w-sm w-full">
            <KeyRound className="h-4 w-4 text-muted ml-3" />
            <input
              value={roomInput}
              onChange={(e) => setRoomInput(e.target.value.toUpperCase())}
              placeholder="Enter 6-letter room code"
              maxLength={8}
              className="flex-1 bg-transparent text-xs font-semibold uppercase outline-none"
            />
            <button onClick={joinRoom} className="btn-primary rounded-full px-4 py-2 text-xs font-semibold">
              Join Room
            </button>
          </div>
        </div>

        {/* Mode & Category Controls */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-1.5">
            {["All", "Board", "Card & Party", "Word & Puzzle", "Casual"].map((c) => (
              <button
                key={c}
                onClick={() => setCategory(c)}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                  category === c ? "bg-gradient-to-r from-pink-500 to-violet-600 text-white" : "glass-panel text-muted hover:text-foreground"
                }`}
              >
                {c}
              </button>
            ))}
          </div>

          <div className="flex rounded-full glass-panel p-1 text-xs font-semibold">
            {([["ai", `Vs ${buddy.name}`], ["local", "Local 2P"], ["online", "Online Room"]] as const).map(([m, label]) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={`rounded-full px-3.5 py-1.5 transition ${mode === m ? "bg-violet-600 text-white" : "text-muted"}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {createdCode && (
          <div className="glass-panel rounded-2xl p-4 flex items-center justify-between">
            <span className="text-sm font-semibold">
              Private Room Code: <code className="rounded bg-white/10 px-2 py-0.5 text-pink-400">{createdCode}</code>
            </span>
            <button
              onClick={() => {
                navigator.clipboard?.writeText(createdCode);
                showToast("Room code copied!");
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-400"
            >
              <Copy className="h-3.5 w-3.5" /> Copy
            </button>
          </div>
        )}

        {/* Games Grid */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((game) => (
            <div key={game.id} className="glass-panel rounded-3xl p-5 flex flex-col justify-between gap-4 hover:-translate-y-1 transition">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-3xl">{game.emoji}</span>
                  <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-semibold text-muted">
                    {game.category}
                  </span>
                </div>
                <h2 className="font-display text-xl font-bold">{game.name}</h2>
                <p className="text-xs text-muted">{game.desc}</p>
              </div>
              <div className="flex items-center gap-2">
                {mode === "online" ? (
                  <button
                    onClick={() => createPrivateRoom(game.id)}
                    className="btn-primary flex-1 inline-flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-semibold"
                  >
                    <Plus className="h-3.5 w-3.5" /> Create Private Room
                  </button>
                ) : (
                  <Link
                    href={`/games/${game.id}?mode=${mode}`}
                    className="btn-primary flex-1 inline-flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-semibold"
                  >
                    Play Now
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Scoreboard Info */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="glass-panel rounded-3xl p-5 flex items-center gap-4">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/20 text-amber-400">
              <Trophy className="h-6 w-6" />
            </span>
            <div>
              <h3 className="font-display text-lg font-bold">Live Scoreboard &amp; History</h3>
              <p className="text-xs text-muted">Finished matches sync automatically to PostgreSQL/SQLite when API is live.</p>
            </div>
          </div>
          <div className="glass-panel rounded-3xl p-5 flex items-center gap-4">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-500/20 text-cyan-400">
              <Users className="h-6 w-6" />
            </span>
            <div>
              <h3 className="font-display text-lg font-bold">Authoritative WebSocket Rooms</h3>
              <p className="text-xs text-muted">Private room codes protect turn order and prevent invalid moves.</p>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
