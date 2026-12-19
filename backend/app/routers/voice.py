from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.models import (
    AICompanionProfile,
    ApprovedMemory,
    User,
    UserPreference,
    VoicePreference,
)
from app.schemas import VoiceLanguageCorrectionRequest, VoiceTurnRequest
from app.security import get_current_user
from app.services.ai_service import (
    LANGUAGE_LABELS,
    build_companion_system_prompt,
    create_openai_realtime_session,
    detect_explicit_mood,
    detect_language,
    extract_safe_slang,
    generate_voice_reply,
)

router = APIRouter(prefix="/api/voice", tags=["Voice-Only AI Companion"])


def _build_prompt_for_user(user: User, db: Session, language_code: str) -> tuple[str, AICompanionProfile, VoicePreference]:
    comp = db.query(AICompanionProfile).filter(AICompanionProfile.user_id == user.id).first()
    voice = db.query(VoicePreference).filter(VoicePreference.user_id == user.id).first()
    prefs = db.query(UserPreference).filter(UserPreference.user_id == user.id).first()

    memories_rows = []
    if prefs and prefs.memory_consent_enabled:
        memories_rows = (
            db.query(ApprovedMemory)
            .filter(ApprovedMemory.user_id == user.id, ApprovedMemory.is_enabled.is_(True), ApprovedMemory.consent_granted.is_(True))
            .all()
        )
    memories = [{"key": m.key, "value": m.value} for m in memories_rows]

    cname = comp.companion_name if comp else "Nova"
    prompt = build_companion_system_prompt(
        user_name=user.nickname or user.preferred_name,
        companion_name=cname,
        personality_preset=comp.personality_preset if comp else "best_friend",
        humor_level=comp.humor_level if comp else 0.75,
        warmth_level=comp.warmth_level if comp else 0.85,
        sarcasm_level=comp.sarcasm_level if comp else 0.35,
        teasing_enabled=comp.teasing_enabled if comp else True,
        energy_level=comp.energy_level if comp else 0.75,
        formality_level=comp.formality_level if comp else 0.2,
        language_code=language_code,
        slang_terms=comp.learned_slang_terms if comp else [],
        approved_memories=memories,
    )
    return prompt, comp, voice


@router.get("/status")
def voice_provider_status():
    return {
        "realtime_configured": bool(settings.openai_api_key),
        "provider": "openai_realtime" if settings.openai_api_key else "browser_fallback",
        "model": settings.openai_realtime_model if settings.openai_api_key else "local-persona-engine",
        "supported_languages": LANGUAGE_LABELS,
        "stores_raw_audio": False,
        "transparency_notice": "Your BuddyAI companion is always transparent that it is artificial intelligence. Voice audio is processed only in real time and never saved by default.",
    }


@router.post("/realtime-session")
async def start_realtime_session(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Mint a short-lived ephemeral WebRTC session secret for OpenAI Realtime API (never leaks server key)."""
    comp = db.query(AICompanionProfile).filter(AICompanionProfile.user_id == user.id).first()
    prefs = db.query(UserPreference).filter(UserPreference.user_id == user.id).first()
    lang = (comp.manual_language_override if comp and comp.manual_language_override else None) or (prefs.primary_language if prefs else "en")
    prompt, comp, voice = _build_prompt_for_user(user, db, lang)
    session = await create_openai_realtime_session(prompt, voice.voice_id if voice else "coral")
    session["companion_name"] = comp.companion_name if comp else "Nova"
    session["user_name"] = user.nickname or user.preferred_name
    session["language"] = lang
    session["language_label"] = LANGUAGE_LABELS.get(lang, "English")
    session["stores_raw_audio"] = False
    return session


@router.post("/turn")
async def process_voice_turn(
    payload: VoiceTurnRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Process one spoken voice utterance when running in browser Speech API + backend persona mode."""
    prefs = db.query(UserPreference).filter(UserPreference.user_id == user.id).first()
    comp = db.query(AICompanionProfile).filter(AICompanionProfile.user_id == user.id).first()

    override = comp.manual_language_override if comp else None
    if prefs and not prefs.auto_detect_language:
        detected_lang, confidence = override or prefs.primary_language, 1.0
    else:
        detected_lang, confidence = detect_language(payload.transcript, override=override or payload.detected_language)

    # Gradual, safe slang adaptation (respects user toggle, never learns offensive words)
    updated_slang = list(comp.learned_slang_terms or []) if comp else []
    if comp and prefs and prefs.slang_adaptation_enabled:
        updated_slang = extract_safe_slang(payload.transcript, updated_slang)
        comp.learned_slang_terms = updated_slang
        comp.detected_language = detected_lang
        db.commit()

    explicit_mood = payload.session_mood or detect_explicit_mood(payload.transcript)
    system_prompt, comp, _ = _build_prompt_for_user(user, db, detected_lang)

    reply_data = await generate_voice_reply(
        transcript=payload.transcript,
        user_name=user.nickname or user.preferred_name,
        companion_name=comp.companion_name if comp else "Nova",
        language_code=detected_lang,
        teasing_enabled=comp.teasing_enabled if comp else True,
        slang_terms=updated_slang,
        system_prompt=system_prompt,
        recent_turns=payload.recent_turns,
        detected_mood=explicit_mood,
    )

    return {
        **reply_data,
        "detected_language": detected_lang,
        "language_label": LANGUAGE_LABELS.get(detected_lang, "English"),
        "language_confidence": confidence,
        "adapted_slang_count": len(updated_slang),
        "is_ai": True,
        "stores_raw_audio": False,
    }


@router.post("/language-correction")
def correct_language_detection(
    payload: VoiceLanguageCorrectionRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    comp = db.query(AICompanionProfile).filter(AICompanionProfile.user_id == user.id).first()
    code = payload.language_code
    if code == "auto":
        if comp:
            comp.manual_language_override = None
        db.commit()
        return {"override": None, "label": "Auto-detect"}
    if code not in LANGUAGE_LABELS:
        code = "en"
    if comp:
        comp.manual_language_override = code
        comp.detected_language = code
    db.commit()
    return {"override": code, "label": LANGUAGE_LABELS[code]}
