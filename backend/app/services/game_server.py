from __future__ import annotations

import asyncio
import random
from typing import Any, Dict, List, Optional, Tuple

from fastapi import WebSocket


# --- Deterministic Authoritative Game State Engines ---

def create_initial_state(game_type: str) -> Dict[str, Any]:
    gt = game_type.lower()
    if gt == "tic-tac-toe":
        return {"board": [""] * 9, "turn": "X", "winner": None, "moves": 0}
    if gt == "connect-four":
        return {"board": [[""] * 7 for _ in range(6)], "turn": "R", "winner": None, "lastMove": None}
    if gt == "rock-paper-scissors":
        return {"round": 1, "choices": {}, "scores": {"p1": 0, "p2": 0}, "lastResult": None, "winner": None}
    if gt == "dots-and-boxes":
        # 3x3 boxes => 4x3 horizontal edges, 3x4 vertical edges
        return {
            "size": 3,
            "hEdges": [[0] * 3 for _ in range(4)],
            "vEdges": [[0] * 4 for _ in range(3)],
            "boxes": [[""] * 3 for _ in range(3)],
            "turn": "p1",
            "scores": {"p1": 0, "p2": 0},
            "winner": None,
        }
    if gt == "word-chain":
        return {"words": ["spark"], "turn": "p1", "lastLetter": "k", "winner": None, "message": "Play a word starting with K"}
    if gt == "colorcard":
        colors = ["coral", "violet", "sky", "gold"]
        deck = [f"{c}:{v}" for c in colors for v in ["1", "2", "3", "4", "5", "6", "7", "8", "9", "skip", "draw2"]]
        random.shuffle(deck)
        p1_hand = [deck.pop() for _ in range(5)]
        p2_hand = [deck.pop() for _ in range(5)]
        top = next((c for c in deck if c.split(":")[1].isdigit()), "coral:5")
        deck.remove(top)
        return {
            "deck": deck,
            "discard": [top],
            "hands": {"p1": p1_hand, "p2": p2_hand},
            "turn": "p1",
            "winner": None,
            "message": f"Match {top.replace(':', ' ')}",
        }
    # Generic synced turn state for other party/board rooms
    return {"turn": "p1", "events": [], "scores": {"p1": 0, "p2": 0}, "winner": None}


def _ttt_winner(b: List[str]) -> Optional[str]:
    lines = [
        (0, 1, 2), (3, 4, 5), (6, 7, 8),
        (0, 3, 6), (1, 4, 7), (2, 5, 8),
        (0, 4, 8), (2, 4, 6),
    ]
    for a, c, d in lines:
        if b[a] and b[a] == b[c] == b[d]:
            return b[a]
    if all(b):
        return "draw"
    return None


def _c4_winner(board: List[List[str]]) -> Optional[str]:
    rows, cols = len(board), len(board[0])
    for r in range(rows):
        for c in range(cols):
            piece = board[r][c]
            if not piece:
                continue
            for dr, dc in ((0, 1), (1, 0), (1, 1), (1, -1)):
                if all(
                    0 <= r + dr * i < rows and 0 <= c + dc * i < cols and board[r + dr * i][c + dc * i] == piece
                    for i in range(4)
                ):
                    return piece
    if all(board[0][c] for c in range(cols)):
        return "draw"
    return None


def apply_move(
    game_type: str,
    state: Dict[str, Any],
    player_slot: str,
    move: Dict[str, Any],
) -> Tuple[Dict[str, Any], Optional[str]]:
    """Apply and validate an authoritative game move. Returns (new_state, error)."""
    gt = game_type.lower()
    if state.get("winner"):
        return state, "Game has already ended."

    if gt == "tic-tac-toe":
        mark = "X" if player_slot == "p1" else "O"
        if state["turn"] != mark:
            return state, "Not your turn."
        idx = move.get("index")
        if not isinstance(idx, int) or idx < 0 or idx > 8 or state["board"][idx]:
            return state, "Invalid cell."
        board = list(state["board"])
        board[idx] = mark
        winner = _ttt_winner(board)
        return {
            "board": board,
            "turn": "O" if mark == "X" else "X",
            "winner": winner,
            "moves": state["moves"] + 1,
        }, None

    if gt == "connect-four":
        mark = "R" if player_slot == "p1" else "Y"
        if state["turn"] != mark:
            return state, "Not your turn."
        col = move.get("col")
        if not isinstance(col, int) or col < 0 or col > 6:
            return state, "Invalid column."
        board = [list(row) for row in state["board"]]
        placed = None
        for r in range(5, -1, -1):
            if not board[r][col]:
                board[r][col] = mark
                placed = {"row": r, "col": col}
                break
        if placed is None:
            return state, "Column is full."
        winner = _c4_winner(board)
        return {
            "board": board,
            "turn": "Y" if mark == "R" else "R",
            "winner": winner,
            "lastMove": placed,
        }, None

    if gt == "rock-paper-scissors":
        choice = move.get("choice")
        if choice not in ("rock", "paper", "scissors"):
            return state, "Choose rock, paper, or scissors."
        choices = dict(state.get("choices", {}))
        choices[player_slot] = choice
        scores = dict(state.get("scores", {"p1": 0, "p2": 0}))
        last_result = state.get("lastResult")
        round_no = state.get("round", 1)
        winner = None
        if "p1" in choices and "p2" in choices:
            c1, c2 = choices["p1"], choices["p2"]
            if c1 == c2:
                last_result = f"Draw! Both picked {c1}."
            elif (c1, c2) in (("rock", "scissors"), ("paper", "rock"), ("scissors", "paper")):
                scores["p1"] += 1
                last_result = f"P1 wins round {round_no} ({c1} beats {c2})."
            else:
                scores["p2"] += 1
                last_result = f"P2 wins round {round_no} ({c2} beats {c1})."
            choices = {}
            round_no += 1
            if scores["p1"] >= 3:
                winner = "p1"
            elif scores["p2"] >= 3:
                winner = "p2"
        return {
            "round": round_no,
            "choices": choices,
            "scores": scores,
            "lastResult": last_result,
            "winner": winner,
        }, None

    if gt == "word-chain":
        if state["turn"] != player_slot:
            return state, "Not your turn."
        word = str(move.get("word", "")).strip().lower()
        if len(word) < 2 or not word.isalpha():
            return state, "Use an alphabetic word (at least 2 letters)."
        if word in state["words"]:
            return state, "That word was already played!"
        if not word.startswith(state["lastLetter"]):
            return state, f"Word must start with '{state['lastLetter'].upper()}'."
        words = list(state["words"]) + [word]
        next_turn = "p2" if player_slot == "p1" else "p1"
        return {
            "words": words,
            "turn": next_turn,
            "lastLetter": word[-1],
            "winner": None,
            "message": f"Nice! Next word must start with {word[-1].upper()}",
        }, None

    if gt == "colorcard":
        if state["turn"] != player_slot:
            return state, "Not your turn."
        action = move.get("action", "play")
        deck = list(state["deck"])
        discard = list(state["discard"])
        hands = {"p1": list(state["hands"]["p1"]), "p2": list(state["hands"]["p2"])}
        other = "p2" if player_slot == "p1" else "p1"

        if action == "draw":
            if deck:
                hands[player_slot].append(deck.pop())
            return {
                "deck": deck,
                "discard": discard,
                "hands": hands,
                "turn": other,
                "winner": None,
                "message": f"{player_slot.upper()} drew a card.",
            }, None

        card = move.get("card")
        if card not in hands[player_slot]:
            return state, "Card not in your hand."
        top_c, top_v = discard[-1].split(":")
        c, v = card.split(":")
        if c != top_c and v != top_v:
            return state, "Card must match the top color or symbol."
        hands[player_slot].remove(card)
        discard.append(card)
        next_turn = other
        msg = f"{player_slot.upper()} played {c} {v}."
        if v == "skip":
            next_turn = player_slot
            msg += " Opponent skipped!"
        elif v == "draw2":
            for _ in range(2):
                if deck:
                    hands[other].append(deck.pop())
            msg += " Opponent drew 2!"
        winner = player_slot if len(hands[player_slot]) == 0 else None
        return {
            "deck": deck,
            "discard": discard,
            "hands": hands,
            "turn": next_turn,
            "winner": winner,
            "message": msg,
        }, None

    # Default event broadcast sync
    events = list(state.get("events", []))[-25:] + [{"by": player_slot, "move": move}]
    next_turn = "p2" if player_slot == "p1" else "p1"
    return {**state, "events": events, "turn": next_turn}, None


class RoomConnectionManager:
    """In-memory WebSocket hub for authoritative real-time multiplayer rooms."""

    def __init__(self) -> None:
        self._rooms: Dict[str, List[Tuple[WebSocket, Dict[str, Any]]]] = {}
        self._lock = asyncio.Lock()

    async def join(self, room_code: str, ws: WebSocket, participant: Dict[str, Any]) -> None:
        async with self._lock:
            self._rooms.setdefault(room_code, []).append((ws, participant))

    async def leave(self, room_code: str, ws: WebSocket) -> None:
        async with self._lock:
            if room_code not in self._rooms:
                return
            self._rooms[room_code] = [(s, p) for s, p in self._rooms[room_code] if s is not ws]
            if not self._rooms[room_code]:
                del self._rooms[room_code]

    async def broadcast(self, room_code: str, message: Dict[str, Any]) -> None:
        conns = list(self._rooms.get(room_code, []))
        dead: List[WebSocket] = []
        for ws, _ in conns:
            try:
                await ws.send_json(message)
            except Exception:
                dead.append(ws)
        for ws in dead:
            await self.leave(room_code, ws)

    def count(self, room_code: str) -> int:
        return len(self._rooms.get(room_code, []))


room_manager = RoomConnectionManager()
