"use client";

import React, { useEffect, useRef, useState } from "react";
import { RotateCcw, Sparkles, Trophy } from "lucide-react";

export interface GameComponentProps {
  mode: "ai" | "local" | "online";
  buddyName: string;
  onFinish?: (result: "win" | "loss" | "draw", score: number) => void;
}

/* ========================= 1. TIC-TAC-TOE ========================= */
const TTT_LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];
function checkTTT(b: string[]) {
  for (const [a, c, d] of TTT_LINES) if (b[a] && b[a] === b[c] && b[a] === b[d]) return b[a];
  return b.every(Boolean) ? "draw" : null;
}
export function TicTacToeGame({ mode, buddyName, onFinish }: GameComponentProps) {
  const [board, setBoard] = useState<string[]>(Array(9).fill(""));
  const [turn, setTurn] = useState<"X" | "O">("X");
  const [winner, setWinner] = useState<string | null>(null);

  const play = (idx: number) => {
    if (board[idx] || winner) return;
    const next = [...board];
    next[idx] = turn;
    setBoard(next);
    const w = checkTTT(next);
    if (w) {
      setWinner(w);
      onFinish?.(w === "X" ? "win" : w === "draw" ? "draw" : "loss", w === "X" ? 100 : 30);
      return;
    }
    if (mode === "ai" && turn === "X") {
      setTurn("O");
      setTimeout(() => {
        const empty = next.map((v, i) => (!v ? i : -1)).filter((i) => i >= 0);
        if (!empty.length) return;
        // Smart move: win if possible, else block, else center, else random
        const pick =
          empty.find((i) => { const t = [...next]; t[i] = "O"; return checkTTT(t) === "O"; }) ??
          empty.find((i) => { const t = [...next]; t[i] = "X"; return checkTTT(t) === "X"; }) ??
          (empty.includes(4) ? 4 : empty[Math.floor(Math.random() * empty.length)]);
        next[pick] = "O";
        setBoard([...next]);
        const aw = checkTTT(next);
        if (aw) {
          setWinner(aw);
          onFinish?.(aw === "O" ? "loss" : aw === "draw" ? "draw" : "win", aw === "draw" ? 50 : 20);
        } else {
          setTurn("X");
        }
      }, 360);
    } else {
      setTurn(turn === "X" ? "O" : "X");
    }
  };

  const reset = () => { setBoard(Array(9).fill("")); setTurn("X"); setWinner(null); };

  return (
    <GameCard title="Tic-Tac-Toe" status={winner ? (winner === "draw" ? "It's a draw!" : `${winner === "X" ? "You" : mode === "ai" ? buddyName : "Player O"} wins!`) : `Turn: ${turn === "X" ? "You (X)" : `${mode === "ai" ? buddyName : "Player O"} (O)`}`} onReset={reset}>
      <div className="mx-auto grid max-w-xs grid-cols-3 gap-2.5">
        {board.map((cell, i) => (
          <button
            key={i}
            onClick={() => play(i)}
            className={`aspect-square rounded-2xl glass-panel text-4xl font-display font-bold transition hover:scale-105 ${
              cell === "X" ? "text-pink-400" : "text-violet-400"
            }`}
          >
            {cell}
          </button>
        ))}
      </div>
    </GameCard>
  );
}

/* ========================= 2. CONNECT FOUR ========================= */
function checkC4(b: string[][]) {
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 7; c++) {
      const p = b[r][c];
      if (!p) continue;
      for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
        if ([0, 1, 2, 3].every((k) => b[r + dr * k]?.[c + dc * k] === p)) return p;
      }
    }
  }
  return b[0].every(Boolean) ? "draw" : null;
}
export function ConnectFourGame({ mode, buddyName, onFinish }: GameComponentProps) {
  const empty = () => Array.from({ length: 6 }, () => Array(7).fill(""));
  const [board, setBoard] = useState<string[][]>(empty);
  const [turn, setTurn] = useState<"R" | "Y">("R");
  const [winner, setWinner] = useState<string | null>(null);

  const drop = (col: number, bState = board, piece: "R" | "Y" = turn): boolean => {
    if (winner) return false;
    const next = bState.map((r) => [...r]);
    let row = -1;
    for (let r = 5; r >= 0; r--) if (!next[r][col]) { row = r; break; }
    if (row === -1) return false;
    next[row][col] = piece;
    setBoard(next);
    const w = checkC4(next);
    if (w) {
      setWinner(w);
      onFinish?.(w === "R" ? "win" : w === "draw" ? "draw" : "loss", w === "R" ? 150 : 40);
      return true;
    }
    if (mode === "ai" && piece === "R") {
      setTurn("Y");
      setTimeout(() => {
        const valid = [0, 1, 2, 3, 4, 5, 6].filter((c) => !next[0][c]);
        if (!valid.length) return;
        const pick = valid.includes(3) && Math.random() < 0.4 ? 3 : valid[Math.floor(Math.random() * valid.length)];
        drop(pick, next, "Y");
      }, 360);
    } else {
      setTurn(piece === "R" ? "Y" : "R");
    }
    return true;
  };

  const reset = () => { setBoard(empty()); setTurn("R"); setWinner(null); };

  return (
    <GameCard title="Connect Four" status={winner ? (winner === "draw" ? "Draw!" : `${winner === "R" ? "Rose (You)" : mode === "ai" ? buddyName : "Gold (P2)"} connected 4!`) : `Turn: ${turn === "R" ? "Rose (You)" : mode === "ai" ? `${buddyName} (Gold)` : "Gold (P2)"}`} onReset={reset}>
      <div className="mx-auto max-w-md rounded-3xl bg-indigo-950/60 p-3 border border-white/10">
        <div className="grid grid-cols-7 gap-2 mb-2">
          {[0, 1, 2, 3, 4, 5, 6].map((c) => (
            <button key={c} onClick={() => drop(c)} className="rounded-full bg-white/10 hover:bg-pink-500/40 py-1 text-[11px] font-bold">
              ↓
            </button>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-2">
          {board.flatMap((row, r) =>
            row.map((cell, c) => (
              <button
                key={`${r}-${c}`}
                onClick={() => drop(c)}
                className={`aspect-square rounded-full transition-all border border-white/10 ${
                  cell === "R" ? "bg-gradient-to-br from-pink-400 to-rose-600 shadow-lg" : cell === "Y" ? "bg-gradient-to-br from-amber-300 to-yellow-500 shadow-lg" : "bg-black/35"
                }`}
              />
            ))
          )}
        </div>
      </div>
    </GameCard>
  );
}

/* ========================= 3. MEMORY MATCH ========================= */
const ICONS = ["🌸", "🎧", "💎", "🌙", "🪩", "🦋", "✨", "🍒"];
export function MemoryMatchGame({ onFinish }: GameComponentProps) {
  const makeDeck = () => [...ICONS, ...ICONS].sort(() => Math.random() - 0.5).map((sym, i) => ({ id: i, sym, flipped: false, matched: false }));
  const [cards, setCards] = useState(makeDeck);
  const [picked, setPicked] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);

  const flip = (idx: number) => {
    if (picked.length === 2 || cards[idx].flipped || cards[idx].matched) return;
    const next = cards.map((c, i) => (i === idx ? { ...c, flipped: true } : c));
    setCards(next);
    const p = [...picked, idx];
    setPicked(p);
    if (p.length === 2) {
      setMoves((m) => m + 1);
      const [a, b] = p;
      if (next[a].sym === next[b].sym) {
        setTimeout(() => {
          setCards((prev) => {
            const u = prev.map((c, i) => (i === a || i === b ? { ...c, matched: true } : c));
            if (u.every((c) => c.matched)) onFinish?.("win", Math.max(50, 200 - moves * 5));
            return u;
          });
          setPicked([]);
        }, 300);
      } else {
        setTimeout(() => {
          setCards((prev) => prev.map((c, i) => (i === a || i === b ? { ...c, flipped: false } : c)));
          setPicked([]);
        }, 650);
      }
    }
  };

  const won = cards.every((c) => c.matched);
  return (
    <GameCard title="Memory Match" status={won ? `Matched all pairs in ${moves} moves!` : `Moves: ${moves}`} onReset={() => { setCards(makeDeck()); setPicked([]); setMoves(0); }}>
      <div className="mx-auto grid max-w-sm grid-cols-4 gap-2.5">
        {cards.map((c, i) => (
          <button
            key={c.id}
            onClick={() => flip(i)}
            className={`aspect-square rounded-2xl text-2xl font-bold transition-all ${
              c.flipped || c.matched ? "bg-gradient-to-br from-pink-500/30 to-violet-600/30 border border-pink-400/50 scale-105" : "glass-panel hover:scale-105"
            }`}
          >
            {c.flipped || c.matched ? c.sym : "✦"}
          </button>
        ))}
      </div>
    </GameCard>
  );
}

/* ========================= 4. COLORCARD (UNO-STYLE) ========================= */
const CARD_COLORS = ["coral", "violet", "sky", "gold"] as const;
const CARD_BG: Record<string, string> = {
  coral: "from-pink-500 to-rose-600",
  violet: "from-violet-500 to-indigo-600",
  sky: "from-sky-400 to-blue-600",
  gold: "from-amber-400 to-orange-500",
};
function randomCard() {
  const c = CARD_COLORS[Math.floor(Math.random() * CARD_COLORS.length)];
  const v = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "SKIP", "+2"][Math.floor(Math.random() * 11)];
  return `${c}:${v}`;
}
export function ColorCardGame({ buddyName, onFinish }: GameComponentProps) {
  const [hand, setHand] = useState<string[]>(() => Array.from({ length: 6 }, randomCard));
  const [aiCount, setAiCount] = useState(6);
  const [top, setTop] = useState("coral:5");
  const [msg, setMsg] = useState("Match color or symbol!");

  const playCard = (idx: number) => {
    const card = hand[idx];
    const [c, v] = card.split(":");
    const [tc, tv] = top.split(":");
    if (c !== tc && v !== tv) { setMsg(`Must match ${tc} or ${tv}!`); return; }
    const next = hand.filter((_, i) => i !== idx);
    setHand(next);
    setTop(card);
    if (next.length === 0) { setMsg("You cleared your hand! Victory!"); onFinish?.("win", 200); return; }
    if (v === "SKIP") { setMsg(`Skipped ${buddyName}! Play again!`); return; }
    if (v === "+2") { setAiCount((n) => n + 2); setMsg(`${buddyName} draws 2!`); return; }
    setTimeout(() => {
      if (Math.random() < 0.72) {
        setAiCount((n) => {
          const left = n - 1;
          if (left <= 0) { setMsg(`${buddyName} wins this round!`); onFinish?.("loss", 50); return 0; }
          setTop(`${Math.random() < 0.5 ? c : CARD_COLORS[Math.floor(Math.random() * 4)]}:${v}`);
          setMsg(`${buddyName} played a card!`);
          return left;
        });
      } else {
        setAiCount((n) => n + 1);
        setMsg(`${buddyName} had to draw!`);
      }
    }, 450);
  };

  const reset = () => { setHand(Array.from({ length: 6 }, randomCard)); setAiCount(6); setTop("coral:5"); setMsg("Match color or symbol!"); };
  const [tc, tv] = top.split(":");

  return (
    <GameCard title="ColorCard (Original Party Card Game)" status={`${msg} • ${buddyName}: ${aiCount} cards`} onReset={reset}>
      <div className="flex flex-col items-center gap-6">
        <div className="flex items-center gap-6">
          <div className={`h-32 w-24 rounded-2xl bg-gradient-to-br ${CARD_BG[tc]} flex flex-col items-center justify-center text-white shadow-aura border border-white/30`}>
            <span className="text-[10px] uppercase tracking-widest opacity-80">{tc}</span>
            <span className="font-display text-3xl font-bold">{tv}</span>
          </div>
          <button onClick={() => setHand((h) => [...h, randomCard()])} className="glass-panel h-32 w-24 rounded-2xl text-xs font-bold hover:bg-white/10">
            + Draw Card
          </button>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          {hand.map((card, i) => {
            const [c, v] = card.split(":");
            return (
              <button key={`${card}-${i}`} onClick={() => playCard(i)} className={`h-24 w-16 rounded-xl bg-gradient-to-br ${CARD_BG[c]} text-white font-display text-xl font-bold shadow-lg hover:-translate-y-2 transition border border-white/25`}>
                {v}
              </button>
            );
          })}
        </div>
      </div>
    </GameCard>
  );
}

/* ========================= 5. WORD CHAIN ========================= */
const AI_WORDS = ["spark", "kindle", "echo", "opal", "lavender", "rhythm", "music", "cloud", "dream", "magic", "canvas", "silk", "velvet", "twilight", "energy", "youth"];
export function WordChainGame({ buddyName, onFinish }: GameComponentProps) {
  const [words, setWords] = useState<string[]>(["spark"]);
  const [input, setInput] = useState("");
  const [msg, setMsg] = useState("Play a word starting with K");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const w = input.trim().toLowerCase();
    const need = words[words.length - 1].slice(-1);
    if (!w.match(/^[a-z]{2,}$/)) { setMsg("Use letters only (at least 2)."); return; }
    if (!w.startsWith(need)) { setMsg(`Word must start with '${need.toUpperCase()}'!`); return; }
    if (words.includes(w)) { setMsg("Already played!"); return; }
    const nextNeed = w.slice(-1);
    const aiPick = AI_WORDS.find((x) => x.startsWith(nextNeed) && !words.includes(x) && x !== w) || `${nextNeed}ora`;
    setWords([...words, w, aiPick]);
    setInput("");
    setMsg(`${buddyName} replied "${aiPick}"! Next starts with '${aiPick.slice(-1).toUpperCase()}'`);
    onFinish?.("win", words.length * 15);
  };

  return (
    <GameCard title="Word Chain" status={msg} onReset={() => { setWords(["spark"]); setMsg("Play a word starting with K"); }}>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {words.map((w, i) => (
            <span key={i} className={`rounded-full px-3.5 py-1 text-xs font-semibold ${i % 2 === 0 ? "bg-violet-500/20 text-violet-300" : "bg-pink-500/20 text-pink-300"}`}>
              {w}
            </span>
          ))}
        </div>
        <form onSubmit={submit} className="flex gap-2">
          <input value={input} onChange={(e) => setInput(e.target.value)} placeholder={`Starts with ${words[words.length - 1].slice(-1).toUpperCase()}...`} className="flex-1 rounded-full border border-white/15 bg-black/5 dark:bg-white/5 px-4 py-2.5 text-sm outline-none focus:border-pink-500" />
          <button className="btn-primary rounded-full px-5 py-2.5 text-sm font-semibold">Play</button>
        </form>
      </div>
    </GameCard>
  );
}

/* ========================= 6. ROCK PAPER SCISSORS ========================= */
export function RPSGame({ buddyName, onFinish }: GameComponentProps) {
  const [scores, setScores] = useState({ you: 0, ai: 0 });
  const [last, setLast] = useState("Pick your move!");

  const play = (choice: "rock" | "paper" | "scissors") => {
    const opts = ["rock", "paper", "scissors"] as const;
    const ai = opts[Math.floor(Math.random() * 3)];
    if (choice === ai) { setLast(`Tie! Both picked ${choice}.`); return; }
    const win = (choice === "rock" && ai === "scissors") || (choice === "paper" && ai === "rock") || (choice === "scissors" && ai === "paper");
    setScores((s) => {
      const next = win ? { ...s, you: s.you + 1 } : { ...s, ai: s.ai + 1 };
      if (next.you === 3) onFinish?.("win", 120);
      return next;
    });
    setLast(win ? `You win! ${choice} beats ${ai}!` : `${buddyName} wins! ${ai} beats ${choice}.`);
  };

  return (
    <GameCard title="Rock Paper Scissors" status={`${last} • Score: ${scores.you} – ${scores.ai}`} onReset={() => { setScores({ you: 0, ai: 0 }); setLast("Pick your move!"); }}>
      <div className="flex justify-center gap-4">
        {([["rock", "🪨"], ["paper", "📄"], ["scissors", "✂️"]] as const).map(([id, emoji]) => (
          <button key={id} onClick={() => play(id)} className="glass-panel flex flex-col items-center gap-2 rounded-3xl px-7 py-5 hover:-translate-y-1 transition">
            <span className="text-4xl">{emoji}</span>
            <span className="text-xs font-bold capitalize">{id}</span>
          </button>
        ))}
      </div>
    </GameCard>
  );
}

/* ========================= 7. TRIVIA / RIDDLES / PARTY DECKS ========================= */
const TRIVIA = [
  { q: "Which Indian silk saree is famous for its woven gold zari border from Tamil Nadu?", opts: ["Kanchipuram", "Bandhani", "Phulkari", "Chanderi"], a: 0 },
  { q: "What color model mixes Red, Green, and Blue light for 3D screens?", opts: ["CMYK", "RGB", "HSV", "Pantone"], a: 1 },
  { q: "Which planet has the most prominent ring system in our solar system?", opts: ["Mars", "Venus", "Saturn", "Mercury"], a: 2 },
  { q: "In music, what does BPM stand for?", opts: ["Beats Per Minute", "Bass Pulse Mode", "Bar Pitch Meter", "Beat Pattern Mix"], a: 0 },
];
export function TriviaGame({ onFinish }: GameComponentProps) {
  const [idx, setIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);

  const pick = (i: number) => {
    const newScore = i === TRIVIA[idx].a ? score + 50 : score;
    setScore(newScore);
    if (idx + 1 >= TRIVIA.length) { setDone(true); onFinish?.("win", newScore); }
    else setIdx(idx + 1);
  };

  return (
    <GameCard title="Trivia Battles" status={done ? `Final Score: ${score} pts!` : `Question ${idx + 1}/${TRIVIA.length} • Score: ${score}`} onReset={() => { setIdx(0); setScore(0); setDone(false); }}>
      {!done ? (
        <div className="space-y-4">
          <p className="font-display text-xl font-bold text-center">{TRIVIA[idx].q}</p>
          <div className="grid sm:grid-cols-2 gap-3">
            {TRIVIA[idx].opts.map((opt, i) => (
              <button key={opt} onClick={() => pick(i)} className="glass-panel rounded-2xl py-3 text-sm font-semibold hover:bg-pink-500/20 transition">
                {opt}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="text-center py-6 space-y-2">
          <Trophy className="h-10 w-10 text-amber-400 mx-auto" />
          <p className="font-display text-2xl font-bold">You scored {score}!</p>
        </div>
      )}
    </GameCard>
  );
}

/* ========================= 8. REACTION CHALLENGE ========================= */
export function ReactionGame({ onFinish }: GameComponentProps) {
  const [phase, setPhase] = useState<"idle" | "wait" | "go" | "done">("idle");
  const [ms, setMs] = useState<number | null>(null);
  const startRef = useRef(0);
  const timerRef = useRef<number | null>(null);

  const start = () => {
    setPhase("wait"); setMs(null);
    timerRef.current = window.setTimeout(() => { setPhase("go"); startRef.current = performance.now(); }, 1200 + Math.random() * 2200);
  };
  useEffect(() => () => { if (timerRef.current) clearTimeout(timerRef.current); }, []);

  const tap = () => {
    if (phase === "wait") { if (timerRef.current) clearTimeout(timerRef.current); setPhase("idle"); setMs(-1); }
    if (phase === "go") { const t = Math.round(performance.now() - startRef.current); setMs(t); setPhase("done"); onFinish?.("win", Math.max(20, 400 - t)); }
  };

  return (
    <GameCard title="Reaction Challenge" status={ms === -1 ? "Too early! Try again." : ms !== null ? `Your reflex: ${ms} ms!` : "Tap when the pad turns emerald!"} onReset={() => { setPhase("idle"); setMs(null); }}>
      <button
        onClick={phase === "idle" || phase === "done" ? start : tap}
        className={`w-full h-44 rounded-3xl font-display text-2xl font-bold text-white transition ${
          phase === "go" ? "bg-emerald-500 scale-[1.01]" : phase === "wait" ? "bg-amber-500" : "bg-gradient-to-br from-violet-600 to-pink-600"
        }`}
      >
        {phase === "idle" ? "Click to Start" : phase === "wait" ? "Wait for Green..." : phase === "go" ? "TAP NOW!" : `${ms} ms — Play Again`}
      </button>
    </GameCard>
  );
}

/* ========================= 9. WORD SCRAMBLE ========================= */
const SCRAMBLES = [
  { word: "velvet", scrambled: "EVVLTE" },
  { word: "melody", scrambled: "LDYMEO" },
  { word: "saree", scrambled: "EERAS" },
  { word: "avatar", scrambled: "ATRAVA" },
];
export function WordScrambleGame({ onFinish }: GameComponentProps) {
  const [idx, setIdx] = useState(0);
  const [guess, setGuess] = useState("");
  const [msg, setMsg] = useState("Unscramble the letters!");
  const check = (e: React.FormEvent) => {
    e.preventDefault();
    if (guess.trim().toLowerCase() === SCRAMBLES[idx].word) {
      setMsg("Nailed it! +50 pts");
      onFinish?.("win", 50);
      setGuess("");
      setIdx((i) => (i + 1) % SCRAMBLES.length);
    } else setMsg("Close! Try another order.");
  };
  return (
    <GameCard title="Word Scramble" status={msg} onReset={() => { setIdx(0); setGuess(""); setMsg("Unscramble the letters!"); }}>
      <div className="text-center space-y-4">
        <div className="font-display text-4xl font-bold tracking-[0.25em] text-gradient">{SCRAMBLES[idx].scrambled}</div>
        <form onSubmit={check} className="flex max-w-sm mx-auto gap-2">
          <input value={guess} onChange={(e) => setGuess(e.target.value)} placeholder="Type your guess..." className="flex-1 rounded-full border border-white/15 bg-black/5 dark:bg-white/5 px-4 py-2 text-sm outline-none" />
          <button className="btn-primary rounded-full px-5 py-2 text-sm font-semibold">Check</button>
        </form>
      </div>
    </GameCard>
  );
}

/* ========================= 10. PARTY CARDS (Would You Rather / Truth or Dare / Riddles) ========================= */
const PARTY_DECKS: Record<string, { q: string; a: string }[]> = {
  "would-you-rather": [
    { q: "Design a viral fashion line for Paris OR compose a chart-topping movie soundtrack?", a: "Ooh, tough! Runways are iconic, but songs live forever." },
    { q: "Always talk in Telugu/Hindi/English song lyrics OR dress in royal velvet everywhere?", a: "Royal velvet everywhere — maximum drama, zero regrets." },
  ],
  "truth-or-dare": [
    { q: "Truth: What's the one outfit trend you secretly love?", a: "No judgment zone here — spill the tea!" },
    { q: "Dare: Switch your avatar's hair color to neon pink for 2 minutes!", a: "Go hit the Hair Studio right now!" },
  ],
  riddles: [
    { q: "I have cities, but no houses. I have mountains, but no trees. What am I?", a: "A map!" },
    { q: "What gets wetter the more it dries?", a: "A towel!" },
  ],
};
export function PartyDeckGame({ gameId, buddyName }: { gameId: string; buddyName: string }) {
  const deck = PARTY_DECKS[gameId] || PARTY_DECKS["would-you-rather"];
  const [idx, setIdx] = useState(0);
  const [revealed, setRevealed] = useState(false);
  return (
    <GameCard title={gameId.replace(/-/g, " ")} status={`Playing with ${buddyName}`} onReset={() => { setIdx(0); setRevealed(false); }}>
      <div className="text-center space-y-5 py-4">
        <p className="font-display text-2xl font-bold max-w-lg mx-auto">{deck[idx].q}</p>
        {revealed && (
          <p className="inline-flex items-center gap-2 rounded-full bg-pink-500/15 px-4 py-2 text-sm text-pink-300">
            <Sparkles className="h-4 w-4" /> {buddyName}: {deck[idx].a}
          </p>
        )}
        <div className="flex justify-center gap-3">
          <button onClick={() => setRevealed(true)} className="glass-panel rounded-full px-5 py-2 text-sm font-semibold">
            {gameId === "riddles" ? "Reveal Answer" : `${buddyName}'s Take`}
          </button>
          <button onClick={() => { setIdx((i) => (i + 1) % deck.length); setRevealed(false); }} className="btn-primary rounded-full px-5 py-2 text-sm font-semibold">
            Next Card →
          </button>
        </div>
      </div>
    </GameCard>
  );
}

/* ========================= 11. BATTLESHIP MINI ========================= */
export function BattleshipMiniGame({ buddyName, onFinish }: GameComponentProps) {
  const [ships] = useState(() => {
    const s = new Set<number>();
    while (s.size < 4) s.add(Math.floor(Math.random() * 25));
    return s;
  });
  const [shots, setShots] = useState<number[]>([]);
  const hits = shots.filter((i) => ships.has(i)).length;
  const fire = (i: number) => {
    if (shots.includes(i) || hits === 4) return;
    const next = [...shots, i];
    setShots(next);
    if (next.filter((x) => ships.has(x)).length === 4) onFinish?.("win", Math.max(80, 300 - next.length * 10));
  };
  return (
    <GameCard title="Battleship Radar" status={hits === 4 ? `Fleet sunk in ${shots.length} shots!` : `Hits: ${hits}/4 • Shots vs ${buddyName}: ${shots.length}`} onReset={() => setShots([])}>
      <div className="mx-auto grid max-w-xs grid-cols-5 gap-2">
        {Array.from({ length: 25 }).map((_, i) => {
          const shot = shots.includes(i);
          const hit = shot && ships.has(i);
          return (
            <button key={i} onClick={() => fire(i)} className={`aspect-square rounded-xl text-lg font-bold transition ${hit ? "bg-rose-500 text-white" : shot ? "bg-slate-700/60 text-slate-400" : "glass-panel hover:bg-cyan-500/20"}`}>
              {hit ? "💥" : shot ? "•" : ""}
            </button>
          );
        })}
      </div>
    </GameCard>
  );
}

/* ========================= 12. LUDO-STYLE RACE ========================= */
export function LudoRaceGame({ buddyName, onFinish }: GameComponentProps) {
  const [pos, setPos] = useState({ you: 0, ai: 0 });
  const [dice, setDice] = useState(1);
  const [msg, setMsg] = useState("First to tile 20 wins!");
  const roll = () => {
    if (pos.you >= 20 || pos.ai >= 20) return;
    const r = Math.floor(Math.random() * 6) + 1;
    const ar = Math.floor(Math.random() * 6) + 1;
    setDice(r);
    const nextYou = Math.min(20, pos.you + r);
    const nextAi = Math.min(20, pos.ai + ar);
    setPos({ you: nextYou, ai: nextAi });
    if (nextYou >= 20) { setMsg("You crossed the finish first!"); onFinish?.("win", 180); }
    else if (nextAi >= 20) { setMsg(`${buddyName} crossed first!`); onFinish?.("loss", 40); }
    else setMsg(`You rolled ${r}, ${buddyName} rolled ${ar}!`);
  };
  return (
    <GameCard title="Ludo Star Race" status={msg} onReset={() => { setPos({ you: 0, ai: 0 }); setMsg("First to tile 20 wins!"); }}>
      <div className="space-y-4">
        <div className="space-y-2">
          <div className="text-xs font-semibold">You ({pos.you}/20)</div>
          <div className="h-4 rounded-full bg-white/10 overflow-hidden"><div className="h-full bg-gradient-to-r from-pink-500 to-rose-500 transition-all" style={{ width: `${(pos.you / 20) * 100}%` }} /></div>
          <div className="text-xs font-semibold">{buddyName} ({pos.ai}/20)</div>
          <div className="h-4 rounded-full bg-white/10 overflow-hidden"><div className="h-full bg-gradient-to-r from-violet-500 to-cyan-400 transition-all" style={{ width: `${(pos.ai / 20) * 100}%` }} /></div>
        </div>
        <button onClick={roll} className="btn-primary rounded-full px-8 py-3 text-sm font-bold mx-auto block">
          🎲 Roll Dice ({dice})
        </button>
      </div>
    </GameCard>
  );
}

/* ========================= 13. QUICK CHESS & CHECKERS BOARD ========================= */
const INIT_CHESS = [
  "♜","♞","♝","♛","♚","♝","♞","♜",
  "♟","♟","♟","♟","♟","♟","♟","♟",
  "","","","","","","","",
  "","","","","","","","",
  "","","","","","","","",
  "","","","","","","","",
  "♙","♙","♙","♙","♙","♙","♙","♙",
  "♖","♘","♗","♕","♔","♗","♘","♖",
];
export function QuickChessGame() {
  const [board, setBoard] = useState([...INIT_CHESS]);
  const [sel, setSel] = useState<number | null>(null);
  const [turn, setTurn] = useState<"White" | "Black">("White");
  const click = (i: number) => {
    if (sel === null) { if (board[i]) setSel(i); return; }
    if (sel === i) { setSel(null); return; }
    const next = [...board];
    next[i] = next[sel];
    next[sel] = "";
    setBoard(next);
    setSel(null);
    setTurn((t) => (t === "White" ? "Black" : "White"));
  };
  return (
    <GameCard title="Chess Arena (Free-play & Local 2P)" status={`Turn: ${turn} • Tap a piece then destination`} onReset={() => { setBoard([...INIT_CHESS]); setSel(null); setTurn("White"); }}>
      <div className="mx-auto grid max-w-md grid-cols-8 rounded-2xl overflow-hidden border border-white/20">
        {board.map((p, i) => {
          const r = Math.floor(i / 8);
          const c = i % 8;
          const dark = (r + c) % 2 === 1;
          return (
            <button key={i} onClick={() => click(i)} className={`aspect-square flex items-center justify-center text-2xl transition ${sel === i ? "bg-pink-500/60" : dark ? "bg-violet-950/70" : "bg-amber-100/20"}`}>
              {p}
            </button>
          );
        })}
      </div>
    </GameCard>
  );
}

function GameCard({
  title,
  status,
  onReset,
  children,
}: {
  title: string;
  status: string;
  onReset: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="glass-panel rounded-3xl p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold capitalize">{title}</h2>
          <p className="text-xs text-muted mt-0.5">{status}</p>
        </div>
        <button onClick={onReset} className="inline-flex items-center gap-1.5 rounded-full bg-white/10 hover:bg-white/15 px-4 py-2 text-xs font-semibold">
          <RotateCcw className="h-3.5 w-3.5" /> Reset
        </button>
      </div>
      {children}
    </div>
  );
}
