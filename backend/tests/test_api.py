from __future__ import annotations

import os
import sys
from pathlib import Path

os.environ["BUDDYAI_ENV"] = "test"

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

_TEST_DB = BACKEND_DIR / "test_buddyai_suite.db"
os.environ["DATABASE_URL"] = f"sqlite:///{_TEST_DB.as_posix()}"

from app.services.ai_service import (
    detect_explicit_mood,
    detect_language,
    extract_safe_slang,
)
from app.services.game_server import apply_move, create_initial_state
from app.security import (
    contains_offensive_content,
    create_token,
    decode_token,
    hash_password,
    verify_password,
)


def test_password_hashing_and_jwt():
    pw = "SuperSecure!2026"
    hashed = hash_password(pw)
    assert verify_password(pw, hashed) is True
    assert verify_password("wrong", hashed) is False
    tok = create_token("user-123", token_type="access")
    payload = decode_token(tok, expected_type="access")
    assert payload["sub"] == "user-123"


def test_multilingual_and_mixed_language_detection():
    lang, _ = detect_language("Nenu bagunnanu mama, ela unnav?")
    assert lang == "te-en"
    lang_te_script, _ = detect_language("నమస్కారం, ఎలా ఉన్నారు?")
    assert lang_te_script == "te"
    lang_hi, _ = detect_language("Yaar kaise ho, mast vibe hai!")
    assert lang_hi == "hi-en"
    lang_ta, _ = detect_language("Machan epdi iruka da?")
    assert lang_ta == "ta-en"
    lang_ko, _ = detect_language("안녕하세요 친구")
    assert lang_ko == "ko"
    lang_en, _ = detect_language("Hey, let's design a minimalist outfit today!")
    assert lang_en == "en"


def test_slang_adaptation_filters_offensive_language():
    safe = extract_safe_slang("That outfit is pure slay bestie, total vibe!")
    assert "slay" in safe and "bestie" in safe and "vibe" in safe
    assert contains_offensive_content("you are an asshole") is True
    filtered = extract_safe_slang("fuck you bro", existing=["chill"])
    assert filtered == ["chill"]


def test_mood_only_detected_from_explicit_text():
    assert detect_explicit_mood("I'm feeling low today, suggest something.") == "sad"
    assert detect_explicit_mood("I want peaceful Telugu songs.") == "peaceful"
    assert detect_explicit_mood("Give me a romantic playlist.") == "romantic"
    assert detect_explicit_mood("Hello there") is None


def test_tictactoe_authoritative_engine():
    st = create_initial_state("tic-tac-toe")
    st, err = apply_move("tic-tac-toe", st, "p1", {"index": 0})
    assert err is None
    st, err = apply_move("tic-tac-toe", st, "p1", {"index": 1})
    assert err == "Not your turn."
    st, _ = apply_move("tic-tac-toe", st, "p2", {"index": 3})
    st, _ = apply_move("tic-tac-toe", st, "p1", {"index": 1})
    st, _ = apply_move("tic-tac-toe", st, "p2", {"index": 4})
    st, _ = apply_move("tic-tac-toe", st, "p1", {"index": 2})
    assert st["winner"] == "X"


def test_connect_four_engine():
    st = create_initial_state("connect-four")
    for c in range(3):
        st, err = apply_move("connect-four", st, "p1", {"col": c})
        assert err is None
        st, err = apply_move("connect-four", st, "p2", {"col": c})
        assert err is None
    st, err = apply_move("connect-four", st, "p1", {"col": 3})
    assert err is None
    assert st["winner"] == "R"


def test_word_chain_and_colorcard_engines():
    st = create_initial_state("word-chain")
    st, err = apply_move("word-chain", st, "p1", {"word": "apple"})
    assert err is not None  # must start with K
    st, err = apply_move("word-chain", st, "p1", {"word": "kind"})
    assert err is None and st["lastLetter"] == "d"

    cc = create_initial_state("colorcard")
    assert len(cc["hands"]["p1"]) == 5
    cc, err = apply_move("colorcard", cc, "p1", {"action": "draw"})
    assert err is None and len(cc["hands"]["p1"]) == 6


def test_fastapi_endpoints_when_installed():
    try:
        from fastapi.testclient import TestClient
    except ImportError:
        return  # Tested fully once backend deps are installed

    from app.database import Base, engine, SessionLocal
    from app.main import app
    from app.seed import seed_catalog

    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    seed_catalog(db)
    db.close()

    try:
        with TestClient(app) as client:
            r = client.get("/api/health")
            assert r.status_code == 200 and r.json()["status"] == "ok"

            # Register
            reg = client.post(
                "/api/auth/register",
                json={
                    "email": "testuser@buddyai.dev",
                    "username": "testuser1",
                    "password": "StrongPassword!123",
                    "preferred_name": "Aarav",
                    "companion_name": "Zara",
                },
            )
            assert reg.status_code == 201
            token = reg.json()["access_token"]
            headers = {"Authorization": f"Bearer {token}"}

            # Characters auto-provisioned
            chars = client.get("/api/characters", headers=headers)
            assert chars.status_code == 200
            assert {c["role"] for c in chars.json()} == {"avatar", "buddy"}

            # Wardrobe seeded
            items = client.get("/api/wardrobe/items?category=indian")
            assert items.status_code == 200
            assert any("Saree" in i["name"] for i in items.json())

            # Consent-based memory strictly rejects unconsented writes
            bad_mem = client.post(
                "/api/memory",
                headers=headers,
                json={"key": "Favorite food", "value": "Biryani", "consent_granted": False},
            )
            assert bad_mem.status_code == 400
            good_mem = client.post(
                "/api/memory",
                headers=headers,
                json={"key": "Favorite food", "value": "Biryani", "consent_granted": True},
            )
            assert good_mem.status_code == 201

            # Voice turn adapts to Telugu + English mix
            v = client.post(
                "/api/voice/turn",
                headers=headers,
                json={"transcript": "Ela unnav mama, play peaceful Telugu songs!"},
            )
            assert v.status_code == 200
            assert v.json()["is_ai"] is True
            assert v.json()["stores_raw_audio"] is False
            assert v.json()["suggested_mood"] == "peaceful"

            # Private game room creation
            room = client.post(
                "/api/games/rooms",
                headers=headers,
                json={"game_type": "tic-tac-toe", "mode": "online", "is_private": True},
            )
            assert room.status_code == 201
            assert len(room.json()["room_code"]) == 6

            # Account deletion cascades cleanly
            d = client.delete("/api/auth/account", headers=headers)
            assert d.status_code == 200
    finally:
        engine.dispose()
        if _TEST_DB.exists():
            _TEST_DB.unlink()
