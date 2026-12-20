"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Award,
  Copy,
  Flame,
  Gamepad2,
  History,
  KeyRound,
  Plus,
  Share2,
  Trophy,
  Users,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { apiRequest } from "@/lib/api";
import { useApp } from "@/lib/app-context";

const GAME_CATALOG = [
  { id: "connect-four", name: "Connect Four", category: "Board", emoji: "🔴", desc: "Drop tokens and connect four in a row.", grad: "from-violet-600/80 to-purple-900/90" },
  { id: "tic-tac-toe", name: "Tic-Tac-Toe", category: "Board", emoji: "❌", desc: "Fast strategy showdown vs smart AI or friends.", grad: "from-indigo-600/80 to-violet-900/90" },
  { id: "chess", name: "Chess", category: "Board", emoji: "♟️", desc: "Classic 8×8 board with crisp touch controls.", grad: "from-slate-700/85 to-violet-950/90" },
  { id: "ludo", name: "Ludo Star Race", category: "Board", emoji: "🎲", desc: "Roll the dice and race to tile 20.", grad: "from-teal-600/80 to-indigo-900/90" },
  { id: "battleship", name: "Battleship Radar", category: "Board", emoji: "🚢", desc: "Hunt hidden ships across the radar grid.", grad: "from-cyan-700/80 to-slate-900/90" },
  { id: "colorcard", name: "ColorCard", category: "Card & Party", emoji: "🃏", desc: "Original UNO-style deck with SKIP & +2.", grad: "from-purple-600/80 to-teal-700/90" },
  { id: "memory-match", name: "Memory Match", category: "Card & Party", emoji: "🧠", desc: "Flip tiles and clear pairs in fewest moves.", grad: "from-fuchsia-700/80 to-indigo-900/90" },
  { id: "trivia", name: "Trivia Battles", category: "Card & Party", emoji: "🏆", desc: "Fast culture, fashion, science & music quiz.", grad: "from-violet-700/80 to-cyan-800/90" },
  { id: "would-you-rather", name: "Would You Rather", category: "Card & Party", emoji: "🤔", desc: "Playful dilemmas with your buddy's take.", grad: "from-indigo-700/80 to-purple-900/90" },
  { id: "truth-or-dare", name: "Truth or Dare", category: "Card & Party", emoji: "🔥", desc: "Fun harmless party prompts for friends.", grad: "from-purple-700/80 to-rose-900/85" },
  { id: "word-chain", name: "Word Chain", category: "Word & Puzzle", emoji: "🔤", desc: "Chain words from the previous last letter.", grad: "from-teal-700/80 to-violet-900/90" },
  { id: "word-scramble", name: "Word Scramble", category: "Word & Puzzle", emoji: "🔀", desc: "Unscramble fashion, music & lifestyle words.", grad: "from-violet-600/80 to-indigo-900/90" },
  { id: "riddles", name: "Riddles", category: "Word & Puzzle", emoji: "💡", desc: "Classic brain-teasers with revealable answers.", grad: "from-cyan-700/80 to-violet-950/90" },
  { id: "rock-paper-scissors", name: "Rock Paper Scissors", category: "Casual", emoji: "✂️", desc: "Best-of-five showdown against AI or friends.", grad: "from-purple-600/80 to-indigo-950/90" },
  { id: "reaction", name: "Reaction Challenge", category: "Casual", emoji: "⚡", desc: "Test your millisecond reflex speed.", grad: "from-teal-600/85 to-purple-900/90" },
];

export default function GamesLobbyPage() {
  const router = useRouter();
  const { backendOnline, buddy, gameHistory, showToast } = useApp();
  const [category, setCategory] = useState("All");
  const [mode, setMode] = useState<"ai" | "local" | "online">("ai");
  const [roomInput, setRoomInput] = useState("");
  const [createdCode, setCreatedCode] = useState<string | null>(null);

  const filtered = category === "All" ? GAME_CATALOG : GAME_CATALOG.filter((g) => g.category === category);

  const stats = useMemo(() => {
    const wins = gameHistory.filter((g) => g.result === "win").length;
    const totalScore = gameHistory.reduce((acc, g) => acc + g.score, 0);
    const uniqueGames = new Set(gameHistory.map((g) => g.game_id)).size;
    const rank = totalScore >= 1000 ? "Grandmaster" : totalScore >= 500 ? "Pro Challenger" : totalScore >= 150 ? "Rising Star" : "Newcomer";
    return { played: gameHistory.length, wins, totalScore, uniqueGames, rank };
  }, [gameHistory]);

  const achievements = [
    { id: "first", title: "First Match", desc: "Play any game", unlocked: stats.played >= 1 },
    { id: "win", title: "First Victory", desc: "Win a match", unlocked: stats.wins >= 1 },
    { id: "variety", title: "Explorer", desc: "Try 3+ different games", unlocked: stats.uniqueGames >= 3 },
    { id: "pts", title: "Score Chaser", desc: "Earn 500+ total pts", unlocked: stats.totalScore >= 500 },
  ];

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
        // fallback code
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

  const copyInvite = (code: string) => {
    const url = `${window.location.origin}/games/tic-tac-toe?mode=online&room=${code}`;
    navigator.clipboard?.writeText(url);
    showToast(`Copied invite link for room ${code}!`);
  };

  return (
    <AppShell>
      <div className="space-y-7">
        {/* Hero */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-400/25 bg-teal-500/10 px-3 py-1 text-xs font-semibold text-teal-300">
              <Gamepad2 className="h-3.5 w-3.5" /> 15 Playable Games • Live Rooms
            </span>
            <h1 className="mt-2 font-display text-4xl font-bold tracking-tight">
              Games Lounge with <span className="text-gradient">{buddy.name}</span>
            </h1>
          </div>

          <div className="glass-panel rounded-full p-1.5 flex items-center gap-2 max-w-sm w-full">
            <KeyRound className="h-4 w-4 text-violet-300 ml-3" />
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

        {/* Scores, Rank & Achievements Strip */}
        <div className="grid gap-4 lg:grid-cols-12">
          <div className="lg:col-span-5 grid grid-cols-3 gap-3">
            <StatTile icon={Trophy} label="Total Score" value={String(stats.totalScore)} accent="text-teal-300" />
            <StatTile icon={Flame} label="Wins / Played" value={`${stats.wins}/${stats.played}`} accent="text-violet-300" />
            <StatTile icon={Users} label="Rank Tier" value={stats.rank.split(" ")[0]} accent="text-purple-300" />
          </div>
          <div className="lg:col-span-7 glass-panel rounded-3xl p-4 flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted mr-1">
              <Award className="h-4 w-4 text-teal-300" /> Achievements
            </span>
            {achievements.map((a) => (
              <span
                key={a.id}
                title={a.desc}
                className={`rounded-full px-3 py-1 text-xs font-semibold border transition ${
                  a.unlocked
                    ? "border-teal-400/40 bg-teal-500/15 text-teal-300"
                    : "border-white/10 bg-white/[0.03] text-muted opacity-65"
                }`}
              >
                {a.unlocked ? "✓ " : "○ "}
                {a.title}
              </span>
            ))}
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
                  category === c ? "bg-gradient-to-r from-violet-600 to-teal-500 text-white" : "glass-panel text-muted hover:text-foreground"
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
          <div className="glass-panel rounded-2xl p-4 flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-semibold">
              Room Code: <code className="rounded bg-white/10 px-2.5 py-0.5 text-teal-300">{createdCode}</code>
            </span>
            <div className="flex gap-3">
              <button onClick={() => { navigator.clipboard?.writeText(createdCode); showToast("Copied room code!"); }} className="inline-flex items-center gap-1 text-xs font-semibold text-violet-300">
                <Copy className="h-3.5 w-3.5" /> Copy Code
              </button>
              <button onClick={() => copyInvite(createdCode)} className="inline-flex items-center gap-1 text-xs font-semibold text-teal-300">
                <Share2 className="h-3.5 w-3.5" /> Copy Invite Link
              </button>
            </div>
          </div>
        )}

        {/* Games Grid with Rich Thumbnails */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((game) => (
            <div key={game.id} className="glass-panel glass-panel-hover rounded-3xl overflow-hidden flex flex-col">
              <div className={`h-24 bg-gradient-to-br ${game.grad} p-4 flex items-end justify-between relative overflow-hidden`}>
                <span className="text-4xl drop-shadow-lg">{game.emoji}</span>
                <span className="rounded-full bg-black/40 border border-white/15 px-2.5 py-0.5 text-[10px] font-semibold text-white/90 backdrop-blur-sm">
                  {game.category}
                </span>
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <h2 className="font-display text-xl font-bold">{game.name}</h2>
                  <p className="text-xs text-muted mt-1">{game.desc}</p>
                </div>
                {mode === "online" ? (
                  <button
                    onClick={() => createPrivateRoom(game.id)}
                    className="btn-primary w-full inline-flex items-center justify-center gap-1.5 rounded-full py-2.5 text-xs font-semibold"
                  >
                    <Plus className="h-3.5 w-3.5" /> Create Private Room
                  </button>
                ) : (
                  <Link
                    href={`/games/${game.id}?mode=${mode}`}
                    className="btn-primary w-full inline-flex items-center justify-center gap-1.5 rounded-full py-2.5 text-xs font-semibold"
                  >
                    Play Now
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Match History */}
        <div className="glass-panel rounded-3xl p-5 space-y-3">
          <h2 className="font-display text-xl font-bold flex items-center gap-2">
            <History className="h-5 w-5 text-violet-300" /> Match History
          </h2>
          {gameHistory.length === 0 ? (
            <p className="text-xs text-muted">Finish any game above to track your score, rank, and achievements automatically.</p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              {gameHistory.slice(0, 8).map((h) => (
                <div key={h.id} className="flex items-center justify-between rounded-2xl bg-white/[0.04] px-4 py-2.5 text-xs">
                  <div>
                    <p className="font-semibold capitalize">{h.game_name}</p>
                    <p className="text-[11px] text-muted">vs {h.opponent} • {h.mode.toUpperCase()} • {h.score} pts</p>
                  </div>
                  <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                    h.result === "win" ? "bg-teal-500/20 text-teal-300" : h.result === "draw" ? "bg-violet-500/20 text-violet-300" : "bg-white/10 text-muted"
                  }`}>
                    {h.result}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}

function StatTile({
  icon: Icon,
  label,
  value,
  accent,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  accent: string;
}) {
  return (
    <div className="glass-panel rounded-2xl p-3.5 flex flex-col justify-between gap-1">
      <Icon className={`h-4 w-4 ${accent}`} />
      <div className="font-display text-xl font-bold leading-tight">{value}</div>
      <div className="text-[10px] text-muted uppercase tracking-wider">{label}</div>
    </div>
  );
}
