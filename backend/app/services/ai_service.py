from __future__ import annotations

import random
import re
from typing import Any, Dict, List, Optional, Tuple

import httpx

from app.config import settings
from app.security import contains_offensive_content

# --- Script / Keyword-based Multilingual & Mixed-Language Detection ---
_SCRIPT_RANGES: List[Tuple[str, re.Pattern[str]]] = [
    ("te", re.compile(r"[\u0C00-\u0C7F]")),  # Telugu
    ("hi", re.compile(r"[\u0900-\u097F]")),  # Devanagari (Hindi)
    ("ta", re.compile(r"[\u0B80-\u0BFF]")),  # Tamil
    ("kn", re.compile(r"[\u0C80-\u0CFF]")),  # Kannada
    ("ml", re.compile(r"[\u0D00-\u0D7F]")),  # Malayalam
    ("ko", re.compile(r"[\uAC00-\uD7AF\u1100-\u11FF]")),  # Korean
]

_ROMANIZED_MARKERS: Dict[str, List[str]] = {
    "te-en": ["ela unnav", "enti", "ra", "mama", "bagunnava", "cheppu", "avunu", "ledu", "machha", "bro enti", "nenu", "chaala", "em", "ikkada", "super ra"],
    "hi-en": ["yaar", "kya hai", "kaise ho", "accha", "bhai", "mast", "thoda", "nahi", "haan", "bohot", "chal", "sun", "theek", "arre"],
    "ta-en": ["da", "machan", "epdi", "iruka", "sollu", "nalla", "romba", "enna", "illa", "super da", "seri", "vaa"],
    "kn-en": ["macha", "hegiddiya", "enu", "chennagide", "heli", "banni", "gottilla", "tumba"],
    "ml-en": ["machane", "entha", "sukhamano", "adipoli", "parayu", "nalla", "sheriyanu"],
    "es": ["hola", "como estas", "qué tal", "amigo", "gracias", "bueno", "estoy", "cancion", "musica", "por favor"],
    "ko": ["annyeong", "daebak", "gomawo", "oppa", "unnie", "jinjja", "sarang", "hwaiting"],
}

_SAFE_SLANG_CANDIDATES = [
    "bro", "bestie", "yaar", "mama", "macha", "machan", "vibe", "lit", "chill",
    "lowkey", "highkey", "no cap", "slay", "fire", "iconic", "mood", "daebak",
    "adipoli", "mast", "super", "fam", "bop", "banger", "sus", "flex", "ghosted",
]

LANGUAGE_LABELS: Dict[str, str] = {
    "en": "English",
    "te": "Telugu",
    "te-en": "Telugu + English",
    "hi": "Hindi",
    "hi-en": "Hindi + English",
    "ta": "Tamil",
    "ta-en": "Tamil + English",
    "kn": "Kannada",
    "kn-en": "Kannada + English",
    "ml": "Malayalam",
    "ml-en": "Malayalam + English",
    "ko": "Korean",
    "es": "Spanish",
}

MOOD_KEYWORDS: Dict[str, List[str]] = {
    "sad": ["sad", "low", "down", "crying", "upset", "blue", "depressed", "baadha", "dukhi"],
    "heartbroken": ["heartbroken", "breakup", "broke my heart", "miss him", "miss her", "ex"],
    "happy": ["happy", "great", "awesome", "excited", "yay", "joy", "good mood", "khush", "santosh"],
    "romantic": ["romantic", "love", "crush", "date", "valentine", "pyaar", "prema", "kadhal"],
    "relaxed": ["relax", "chill", "calm", "unwind", "easy"],
    "stressed": ["stress", "anxious", "overwhelmed", "exam", "deadline", "pressure", "tension"],
    "angry": ["angry", "mad", "furious", "annoyed", "irritated", "frustrated"],
    "motivated": ["motivat", "workout", "gym", "grind", "hustle", "productive", "study"],
    "lonely": ["lonely", "alone", "nobody", "miss having"],
    "nostalgic": ["nostalg", "old memories", "childhood", "throwback", "miss those days"],
    "energetic": ["energy", "energetic", "party", "dance", "pump", "hype"],
    "sleepy": ["sleep", "tired", "bedtime", "exhausted", "nap"],
    "confident": ["confident", "confidence", "boss", "slay", "unstoppable"],
    "peaceful": ["peace", "peaceful", "quiet", "meditat", "serene", "soft"],
}


def detect_language(text: str, override: Optional[str] = None) -> Tuple[str, float]:
    """Detect script/mixed language automatically without assuming user identity from accent."""
    if override and override in LANGUAGE_LABELS:
        return override, 1.0
    if not text:
        return "en", 0.5

    has_latin = bool(re.search(r"[A-Za-z]", text))
    for code, pattern in _SCRIPT_RANGES:
        if pattern.search(text):
            # Detect code-switching (e.g. Telugu + English)
            if has_latin and code in ("te", "hi", "ta", "kn", "ml"):
                return f"{code}-en", 0.92
            return code, 0.96

    lower = f" {text.lower()} "
    best_code = "en"
    best_hits = 0
    for code, markers in _ROMANIZED_MARKERS.items():
        hits = sum(1 for m in markers if f" {m} " in lower or (len(m) > 4 and m in lower))
        if hits > best_hits:
            best_hits = hits
            best_code = code

    if best_hits >= 1:
        return best_code, min(0.88, 0.58 + best_hits * 0.12)
    return "en", 0.8


def extract_safe_slang(text: str, existing: Optional[List[str]] = None) -> List[str]:
    """Gradually learn harmless conversational slang; never copy offensive language."""
    if contains_offensive_content(text):
        return list(existing or [])
    lower = text.lower()
    merged = list(existing or [])
    for term in _SAFE_SLANG_CANDIDATES:
        if re.search(rf"\b{re.escape(term)}\b", lower) and term not in merged:
            merged.append(term)
    return merged[-20:]


def detect_explicit_mood(text: str) -> Optional[str]:
    """Only infer mood from what the user explicitly says — never from voice pitch or face."""
    lower = text.lower()
    for mood, keywords in MOOD_KEYWORDS.items():
        if any(k in lower for k in keywords):
            return mood
    return None


def build_companion_system_prompt(
    user_name: str,
    companion_name: str,
    personality_preset: str,
    humor_level: float,
    warmth_level: float,
    sarcasm_level: float,
    teasing_enabled: bool,
    energy_level: float,
    formality_level: float,
    language_code: str,
    slang_terms: List[str],
    approved_memories: List[Dict[str, str]],
) -> str:
    lang_label = LANGUAGE_LABELS.get(language_code, "English")
    slang_str = ", ".join(slang_terms[:10]) if slang_terms else "match the user naturally"
    memory_lines = "\n".join(f"- {m['key']}: {m['value']}" for m in approved_memories[:12]) or "- (No saved memories yet)"

    return f"""You are {companion_name}, a voice-first AI best friend inside BuddyAI talking to {user_name}.

TRANSPARENCY & SAFETY:
- Always stay honest that you are an AI companion if asked or when relevant; never pretend to be a real human.
- Never use abusive, discriminatory, vulgar, humiliating, or seriously insulting language.
- Friendly teasing and harmless roasting are {'encouraged gently' if teasing_enabled else 'turned off'}.
- Never infer someone's identity from their accent. Never blindly copy offensive slang.
- Do not assume mood from voice pitch; ask naturally if unclear, and only react to what {user_name} actually says.

VOICE-ONLY STYLE:
- Speak naturally in 1–3 conversational sentences suitable for real-time spoken audio.
- Use natural rhythm, warmth, and playful pauses. Avoid markdown, bullet lists, emojis, or robotic assistant phrasing.
- Address the user naturally as {user_name}. Respond naturally when called {companion_name}.

PERSONALITY TUNING:
- Preset: {personality_preset}
- Warmth: {int(warmth_level * 100)}% | Humor: {int(humor_level * 100)}% | Playful sarcasm: {int(sarcasm_level * 100)}%
- Energy: {int(energy_level * 100)}% | Formality: {int(formality_level * 100)}%

LANGUAGE & SLANG ADAPTATION:
- Current detected/selected language: {lang_label} ({language_code}).
- Respond naturally in the same language (including mixed-language code-switching like Telugu+English, Hindi+English, Tamil+English).
- Safe slang style mirrors: {slang_str}.

APPROVED CONSENT-BASED MEMORIES (only reference naturally):
{memory_lines}
"""


async def create_openai_realtime_session(
    system_prompt: str,
    voice_id: str = "coral",
) -> Dict[str, Any]:
    """Mint an ephemeral OpenAI Realtime API client secret on the backend (API key stays server-side)."""
    if not settings.openai_api_key:
        return {
            "mode": "browser_fallback",
            "reason": "OPENAI_API_KEY is not configured on the server. Using browser Web Speech API + BuddyAI persona engine.",
            "realtime_supported": False,
        }

    valid_voices = {"alloy", "ash", "ballad", "coral", "echo", "sage", "shimmer", "verse"}
    selected_voice = voice_id if voice_id in valid_voices else settings.openai_realtime_voice

    async with httpx.AsyncClient(timeout=20.0) as client:
        resp = await client.post(
            "https://api.openai.com/v1/realtime/sessions",
            headers={
                "Authorization": f"Bearer {settings.openai_api_key}",
                "Content-Type": "application/json",
            },
            json={
                "model": settings.openai_realtime_model,
                "voice": selected_voice,
                "instructions": system_prompt,
                "input_audio_transcription": {"model": "whisper-1"},
                "turn_detection": {
                    "type": "server_vad",
                    "threshold": 0.5,
                    "prefix_padding_ms": 300,
                    "silence_duration_ms": 500,
                    "create_response": True,
                },
            },
        )
        if resp.status_code >= 400:
            return {
                "mode": "browser_fallback",
                "reason": f"OpenAI Realtime session creation returned {resp.status_code}. Falling back to local voice mode.",
                "realtime_supported": False,
            }
        data = resp.json()
        return {
            "mode": "openai_realtime",
            "realtime_supported": True,
            "client_secret": data.get("client_secret"),
            "model": settings.openai_realtime_model,
            "voice": selected_voice,
            "sdp_url": f"https://api.openai.com/v1/realtime?model={settings.openai_realtime_model}",
        }


async def generate_voice_reply(
    transcript: str,
    user_name: str,
    companion_name: str,
    language_code: str,
    teasing_enabled: bool,
    slang_terms: List[str],
    system_prompt: str,
    recent_turns: Optional[List[Dict[str, str]]] = None,
    detected_mood: Optional[str] = None,
) -> Dict[str, Any]:
    """Generate a spoken-style response via OpenAI (if configured) or a smart multilingual local fallback."""
    if contains_offensive_content(transcript):
        return {
            "reply_text": f"Whoa {user_name}, let's keep things friendly! I'm your AI best friend, so throw me good vibes instead and we'll keep rolling.",
            "expression": "calm",
            "suggested_mood": None,
            "provider": "safety_filter",
        }

    # Try OpenAI Chat API if key is set
    if settings.openai_api_key:
        messages: List[Dict[str, str]] = [{"role": "system", "content": system_prompt}]
        for turn in (recent_turns or [])[-8:]:
            role = turn.get("role", "user")
            content = turn.get("content", "")
            if role in ("user", "assistant") and content:
                messages.append({"role": role, "content": content[:500]})
        messages.append({"role": "user", "content": transcript})
        try:
            async with httpx.AsyncClient(timeout=20.0) as client:
                resp = await client.post(
                    "https://api.openai.com/v1/chat/completions",
                    headers={"Authorization": f"Bearer {settings.openai_api_key}"},
                    json={
                        "model": settings.openai_chat_model,
                        "messages": messages,
                        "temperature": 0.85,
                        "max_tokens": 160,
                    },
                )
                if resp.status_code == 200:
                    reply = resp.json()["choices"][0]["message"]["content"].strip()
                    return {
                        "reply_text": reply,
                        "expression": _pick_expression(detected_mood, reply),
                        "suggested_mood": detected_mood,
                        "provider": "openai",
                    }
        except Exception:
            pass

    # Expressive, multilingual local fallback when OPENAI_API_KEY isn't configured
    lower = transcript.lower()
    roast_tag = f" Okay, maybe you're just avoiding homework, {user_name}." if teasing_enabled and random.random() < 0.25 else ""

    if "are you real" in lower or "are you human" in lower or "who are you" in lower:
        reply = f"I'm {companion_name}, your AI best friend! Definitely artificial intelligence, zero pretending — just here to hype you up, play games, and find your vibe, {user_name}."
        return {"reply_text": reply, "expression": "smile", "suggested_mood": detected_mood, "provider": "local_companion"}

    if any(k in lower for k in ["song", "music", "playlist", "listen", "play something"]):
        mood = detected_mood or "peaceful"
        if language_code.startswith("te"):
            reply = f"Got you, {user_name}! For a {mood} mood, let's pull up some dreamy Telugu melodies and cozy indie tracks. Tap the Music world whenever you're ready to queue them."
        elif language_code.startswith("hi"):
            reply = f"Arre bilkul {user_name}! For that {mood} vibe, I've queued up soulful Hindi acoustic and Bollywood chill picks in your Music Lounge."
        elif language_code.startswith("ta"):
            reply = f"Super {user_name}! For your {mood} mood, I'd totally spin some breezy Tamil melodies. Want to peek at the Music Lounge?"
        else:
            reply = f"Ooh I love that energy, {user_name}. Since you're feeling {mood}, I can line up matching tracks in the Music Lounge right now — want something soft, nostalgic, or upbeat?"
        return {"reply_text": reply, "expression": "excited", "suggested_mood": mood, "provider": "local_companion"}

    if any(k in lower for k in ["game", "play", "chess", "ludo", "uno", "trivia", "bored"]):
        reply = f"Ooh challenge accepted, {user_name}! Head over to the Game Lobby — I'm ready to beat you at Connect Four, Tic-Tac-Toe, Checkers, or ColorCard.{roast_tag}"
        return {"reply_text": reply, "expression": "playful", "suggested_mood": detected_mood, "provider": "local_companion"}

    if any(k in lower for k in ["outfit", "wear", "dress", "fashion", "saree", "makeup", "style", "look"]):
        reply = f"Fashion emergency or glow-up time, {user_name}? Let's hit the Fashion Studio! We can layer an embroidered saree, streetwear hoodie, or design a brand-new custom piece together."
        return {"reply_text": reply, "expression": "happy", "suggested_mood": detected_mood, "provider": "local_companion"}

    if detected_mood in ("sad", "heartbroken", "lonely", "stressed"):
        replies = {
            "te-en": f"Hey {user_name}, take a deep breath mama. I'm right here with you as your AI buddy — tell me what's on your mind, or we can play a calm playlist together.",
            "hi-en": f"Arre {user_name}, I'm right here yaar. No rushing, take a slow breath — want to vent, distract ourselves with a fun game, or put on comforting music?",
            "ta-en": f"Hey {user_name}, don't carry it alone machan. I'm right here — want to talk it out or queue something peaceful?",
        }
        reply = replies.get(
            language_code,
            f"I'm really glad you told me, {user_name}. I'm right here with you. Want to talk about what's making you feel {detected_mood}, or switch on a soothing {detected_mood} playlist?",
        )
        return {"reply_text": reply, "expression": "caring", "suggested_mood": detected_mood, "provider": "local_companion"}

    if language_code.startswith("te"):
        reply = f"Super {user_name}! Nenu mee AI best friend {companion_name}. Cheppu, ee roju em plan — fashion studio lo new look try cheddama, game aadudama, lekapothe manchi music vinadama?"
    elif language_code.startswith("hi"):
        reply = f"Arre wah {user_name}! Main hoon {companion_name}, tumhara AI best friend. Batao yaar, aaj kya scene hai — outfit design karein, game khelein, ya mast gaane sunein?"
    elif language_code.startswith("ta"):
        reply = f"Vanakkam {user_name}! Naan {companion_name}, unga AI best friend. Solu da, innaiki enna vibe — game aadalam, music kekkalam, illa fashion studio polama?"
    elif language_code == "ko":
        reply = f"Annyeong {user_name}! I'm {companion_name}, your AI bestie. Daebak vibe today — want to design a Korean-inspired outfit, play a quick game, or discover music?"
    elif language_code == "es":
        reply = f"Hola {user_name}! Soy {companion_name}, tu mejor amigo AI. Qué buena vibra — ¿exploramos moda, jugamos una partida o buscamos música para tu mood?"
    else:
        pool = [
            f"Love hearing from you, {user_name}! Your AI bestie {companion_name} is locked in. What's the main quest today — outfit glow-up, game showdown, or just vibing?{roast_tag}",
            f"Okay {user_name}, I'm officially listening! That actually sounds super interesting — tell me the whole story, don't skip the dramatic parts.",
            f"Honestly {user_name}, you always bring the best plot twists. Wait — are we celebrating, venting, or starting a tiny bit of chaos today?",
        ]
        reply = random.choice(pool)

    return {
        "reply_text": reply,
        "expression": _pick_expression(detected_mood, reply),
        "suggested_mood": detected_mood,
        "provider": "local_companion",
    }


def _pick_expression(mood: Optional[str], reply: str) -> str:
    if mood in ("sad", "heartbroken", "lonely", "stressed"):
        return "caring"
    if mood in ("happy", "energetic", "excited", "confident"):
        return "excited"
    if "roast" in reply.lower() or "beat you" in reply.lower():
        return "playful"
    return "smile"
