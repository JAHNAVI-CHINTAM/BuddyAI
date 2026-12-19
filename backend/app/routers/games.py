from __future__ import annotations

from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, WebSocket, WebSocketDisconnect
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.database import SessionLocal, get_db
from app.models import (
    Friend,
    GameEvent,
    GameSession,
    Invitation,
    MultiplayerRoom,
    User,
)
from app.schemas import CreateRoomRequest, InviteRequest, RecordGameSessionRequest
from app.security import authenticate_ws_token, generate_room_code, get_current_user
from app.services.game_server import apply_move, create_initial_state, room_manager

router = APIRouter(prefix="/api/games", tags=["Multiplayer Gaming World"])


@router.get("/rooms")
def list_open_rooms(db: Session = Depends(get_db)):
    rooms = (
        db.query(MultiplayerRoom)
        .filter(MultiplayerRoom.is_private.is_(False), MultiplayerRoom.status != "finished")
        .order_by(MultiplayerRoom.created_at.desc())
        .limit(20)
        .all()
    )
    return [
        {
            "room_code": r.room_code,
            "game_type": r.game_type,
            "mode": r.mode,
            "status": r.status,
            "player_count": len(r.players or []),
            "max_players": r.max_players,
        }
        for r in rooms
    ]


@router.post("/rooms", status_code=201)
def create_room(payload: CreateRoomRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    code = generate_room_code(6)
    while db.query(MultiplayerRoom).filter(MultiplayerRoom.room_code == code).first():
        code = generate_room_code(6)
    room = MultiplayerRoom(
        room_code=code,
        game_type=payload.game_type,
        mode=payload.mode,
        host_user_id=user.id,
        is_private=payload.is_private,
        status="waiting",
        max_players=payload.max_players,
        players=[{"user_id": user.id, "name": user.preferred_name, "slot": "p1"}],
        state_json=create_initial_state(payload.game_type),
    )
    db.add(room)
    db.commit()
    db.refresh(room)
    return {
        "id": room.id,
        "room_code": room.room_code,
        "game_type": room.game_type,
        "mode": room.mode,
        "is_private": room.is_private,
        "players": room.players,
        "state": room.state_json,
    }


@router.post("/rooms/{room_code}/join")
def join_room(room_code: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    room = db.query(MultiplayerRoom).filter(MultiplayerRoom.room_code == room_code.upper()).first()
    if not room:
        raise HTTPException(status_code=404, detail="Room code not found.")
    players = list(room.players or [])
    existing = next((p for p in players if p.get("user_id") == user.id), None)
    if not existing:
        if len(players) >= room.max_players:
            raise HTTPException(status_code=400, detail="Room is full.")
        slot = f"p{len(players) + 1}"
        players.append({"user_id": user.id, "name": user.preferred_name, "slot": slot})
        room.players = players
        if len(players) >= 2:
            room.status = "active"
        db.commit()
    return {
        "room_code": room.room_code,
        "game_type": room.game_type,
        "status": room.status,
        "players": room.players,
        "state": room.state_json,
    }


@router.get("/rooms/{room_code}")
def get_room(room_code: str, db: Session = Depends(get_db)):
    room = db.query(MultiplayerRoom).filter(MultiplayerRoom.room_code == room_code.upper()).first()
    if not room:
        raise HTTPException(status_code=404, detail="Room not found.")
    return {
        "room_code": room.room_code,
        "game_type": room.game_type,
        "status": room.status,
        "players": room.players,
        "state": room.state_json,
        "online_connections": room_manager.count(room.room_code),
    }


@router.post("/sessions", status_code=201)
def record_game_session(payload: RecordGameSessionRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    room_id = None
    if payload.room_code:
        room = db.query(MultiplayerRoom).filter(MultiplayerRoom.room_code == payload.room_code.upper()).first()
        if room:
            room_id = room.id
    session = GameSession(
        room_id=room_id,
        user_id=user.id,
        game_type=payload.game_type,
        mode=payload.mode,
        result=payload.result,
        score=payload.score,
        opponent_name=payload.opponent_name,
        duration_seconds=payload.duration_seconds,
        ended_at=datetime.now(timezone.utc),
    )
    db.add(session)
    db.flush()
    db.add(GameEvent(session_id=session.id, actor_id=user.id, event_type="finish", payload={"result": payload.result, "score": payload.score}))
    db.commit()
    return {"id": session.id, "recorded": True}


@router.get("/history")
def get_game_history(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = (
        db.query(GameSession)
        .filter(GameSession.user_id == user.id)
        .order_by(GameSession.started_at.desc())
        .limit(40)
        .all()
    )
    return [
        {
            "id": r.id,
            "game_type": r.game_type,
            "mode": r.mode,
            "result": r.result,
            "score": r.score,
            "opponent_name": r.opponent_name,
            "duration_seconds": r.duration_seconds,
            "started_at": r.started_at.isoformat() if r.started_at else None,
        }
        for r in rows
    ]


@router.get("/scoreboard")
def get_scoreboard(db: Session = Depends(get_db)):
    rows = (
        db.query(
            User.username,
            User.preferred_name,
            func.count(GameSession.id).label("games_played"),
            func.coalesce(func.sum(GameSession.score), 0).label("total_score"),
        )
        .join(GameSession, GameSession.user_id == User.id)
        .group_by(User.id, User.username, User.preferred_name)
        .order_by(func.coalesce(func.sum(GameSession.score), 0).desc())
        .limit(15)
        .all()
    )
    return [
        {"rank": idx + 1, "username": r.username, "name": r.preferred_name, "games_played": r.games_played, "total_score": int(r.total_score)}
        for idx, r in enumerate(rows)
    ]


@router.post("/invitations", status_code=201)
def create_invitation(payload: InviteRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    inv = Invitation(
        sender_user_id=user.id,
        recipient_user_id=payload.recipient_user_id,
        recipient_email=payload.recipient_email,
        room_code=payload.room_code.upper() if payload.room_code else None,
        invitation_type=payload.invitation_type,
        status="pending",
    )
    db.add(inv)
    db.commit()
    db.refresh(inv)
    return {"id": inv.id, "room_code": inv.room_code, "status": inv.status}


@router.get("/friends")
def list_friends(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    links = db.query(Friend).filter(Friend.user_id == user.id).all()
    results = []
    for link in links:
        fuser = db.query(User).filter(User.id == link.friend_user_id).first()
        if fuser:
            results.append({"id": link.id, "user_id": fuser.id, "username": fuser.username, "name": fuser.preferred_name, "status": link.status})
    return results


@router.websocket("/ws/{room_code}")
async def game_room_websocket(
    websocket: WebSocket,
    room_code: str,
    token: str = Query(default=""),
):
    """Authoritative real-time WebSocket endpoint for private and public game rooms."""
    code = room_code.upper()
    await websocket.accept()
    db = SessionLocal()
    try:
        user = authenticate_ws_token(token, db)
        room = db.query(MultiplayerRoom).filter(MultiplayerRoom.room_code == code).first()
        if not room:
            await websocket.send_json({"type": "error", "message": "Room not found."})
            await websocket.close(code=4004)
            return

        display_name = user.preferred_name if user else "Guest Player"
        actor_id = user.id if user else f"guest-{id(websocket)}"

        players = list(room.players or [])
        existing = next((p for p in players if p.get("user_id") == actor_id), None)
        if not existing:
            slot = "p1" if not players else ("p2" if len(players) == 1 else f"spectator-{len(players)+1}")
            existing = {"user_id": actor_id, "name": display_name, "slot": slot}
            if slot in ("p1", "p2"):
                players.append(existing)
                room.players = players
                if len(players) >= 2:
                    room.status = "active"
                db.commit()

        await room_manager.join(code, websocket, existing)
        await room_manager.broadcast(
            code,
            {"type": "room_state", "room_code": code, "game_type": room.game_type, "players": room.players, "state": room.state_json, "status": room.status},
        )

        while True:
            data = await websocket.receive_json()
            msg_type = data.get("type")
            db.refresh(room)
            if msg_type == "move":
                new_state, err = apply_move(room.game_type, room.state_json or {}, existing["slot"], data.get("move", {}))
                if err:
                    await websocket.send_json({"type": "move_rejected", "message": err})
                else:
                    room.state_json = new_state
                    if new_state.get("winner"):
                        room.status = "finished"
                    db.commit()
                    await room_manager.broadcast(
                        code,
                        {"type": "room_state", "room_code": code, "game_type": room.game_type, "players": room.players, "state": room.state_json, "status": room.status},
                    )
            elif msg_type == "reset":
                room.state_json = create_initial_state(room.game_type)
                room.status = "active"
                db.commit()
                await room_manager.broadcast(
                    code,
                    {"type": "room_state", "room_code": code, "game_type": room.game_type, "players": room.players, "state": room.state_json, "status": room.status},
                )
            elif msg_type == "ping":
                await websocket.send_json({"type": "pong"})
    except WebSocketDisconnect:
        await room_manager.leave(code, websocket)
    finally:
        db.close()
