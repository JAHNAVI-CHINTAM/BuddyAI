"use client";

import React, { Suspense, use } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Copy, Users } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import {
  BattleshipMiniGame,
  ColorCardGame,
  ConnectFourGame,
  LudoRaceGame,
  MemoryMatchGame,
  PartyDeckGame,
  QuickChessGame,
  ReactionGame,
  RPSGame,
  TicTacToeGame,
  TriviaGame,
  WordChainGame,
  WordScrambleGame,
} from "@/components/games/PlayableGames";
import { apiRequest } from "@/lib/api";
import { useApp } from "@/lib/app-context";

function GameArenaInner({ gameId }: { gameId: string }) {
  const search = useSearchParams();
  const mode = (search.get("mode") as "ai" | "local" | "online") || "ai";
  const room = search.get("room");
  const { buddy, backendOnline, showToast } = useApp();

  const onFinish = (result: "win" | "loss" | "draw", score: number) => {
    showToast(result === "win" ? `GG! You earned ${score} pts!` : `Round ended (${result}).`);
    if (backendOnline) {
      apiRequest("/api/games/sessions", {
        method: "POST",
        body: JSON.stringify({
          game_type: gameId,
          mode,
          result,
          score,
          opponent_name: mode === "ai" ? buddy.name : "Friend",
          room_code: room || undefined,
        }),
      }).catch(() => {});
    }
  };

  const renderGame = () => {
    switch (gameId) {
      case "tic-tac-toe":
        return <TicTacToeGame mode={mode} buddyName={buddy.name} onFinish={onFinish} />;
      case "connect-four":
        return <ConnectFourGame mode={mode} buddyName={buddy.name} onFinish={onFinish} />;
      case "memory-match":
        return <MemoryMatchGame mode={mode} buddyName={buddy.name} onFinish={onFinish} />;
      case "colorcard":
        return <ColorCardGame mode={mode} buddyName={buddy.name} onFinish={onFinish} />;
      case "word-chain":
        return <WordChainGame mode={mode} buddyName={buddy.name} onFinish={onFinish} />;
      case "word-scramble":
        return <WordScrambleGame mode={mode} buddyName={buddy.name} onFinish={onFinish} />;
      case "rock-paper-scissors":
        return <RPSGame mode={mode} buddyName={buddy.name} onFinish={onFinish} />;
      case "trivia":
        return <TriviaGame mode={mode} buddyName={buddy.name} onFinish={onFinish} />;
      case "reaction":
        return <ReactionGame mode={mode} buddyName={buddy.name} onFinish={onFinish} />;
      case "battleship":
        return <BattleshipMiniGame mode={mode} buddyName={buddy.name} onFinish={onFinish} />;
      case "ludo":
        return <LudoRaceGame mode={mode} buddyName={buddy.name} onFinish={onFinish} />;
      case "chess":
        return <QuickChessGame />;
      case "would-you-rather":
      case "truth-or-dare":
      case "riddles":
        return <PartyDeckGame gameId={gameId} buddyName={buddy.name} />;
      default:
        return <TicTacToeGame mode={mode} buddyName={buddy.name} onFinish={onFinish} />;
    }
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-4xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/games" className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-foreground">
            <ArrowLeft className="h-4 w-4" /> Back to Lobby
          </Link>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full glass-panel px-3 py-1 text-xs font-semibold capitalize">
              <Users className="h-3.5 w-3.5 text-cyan-400" />
              {mode === "ai" ? `Vs ${buddy.name} (AI)` : mode === "local" ? "Local 2-Player" : `Online Room`}
            </span>
            {room && (
              <button
                onClick={() => {
                  navigator.clipboard?.writeText(room);
                  showToast(`Copied room code ${room}`);
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-pink-500/20 px-3 py-1 text-xs font-bold text-pink-300"
              >
                {room} <Copy className="h-3 w-3" />
              </button>
            )}
          </div>
        </div>

        {renderGame()}
      </div>
    </AppShell>
  );
}

export default function IndividualGamePage({ params }: { params: Promise<{ gameId: string }> }) {
  const { gameId } = use(params);
  return (
    <Suspense fallback={<div className="min-h-screen aura-bg flex items-center justify-center text-sm text-muted">Loading Game Arena...</div>}>
      <GameArenaInner gameId={gameId} />
    </Suspense>
  );
}
