from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import (
    AICompanionProfile,
    ApprovedMemory,
    CharacterProfile,
    MusicPreference,
    User,
    UserPreference,
    VoicePreference,
)
from app.schemas import (
    CompanionUpdateRequest,
    OnboardingRequest,
    PreferencesUpdateRequest,
    ProfileUpdateRequest,
    VoicePreferenceUpdateRequest,
)
from app.security import get_current_user, moderate_user_text

router = APIRouter(prefix="/api/profile", tags=["Profile & Personalization"])


@router.get("")
def get_full_profile(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    prefs = db.query(UserPreference).filter(UserPreference.user_id == user.id).first()
    companion = db.query(AICompanionProfile).filter(AICompanionProfile.user_id == user.id).first()
    voice = db.query(VoicePreference).filter(VoicePreference.user_id == user.id).first()
    music = db.query(MusicPreference).filter(MusicPreference.user_id == user.id).first()

    return {
        "user": {
            "id": user.id,
            "email": user.email,
            "username": user.username,
            "preferred_name": user.preferred_name,
            "nickname": user.nickname,
            "profile_picture_url": user.profile_picture_url,
            "onboarding_completed": user.onboarding_completed,
        },
        "preferences": {
            "theme": prefs.theme if prefs else "dark",
            "primary_language": prefs.primary_language if prefs else "en",
            "auto_detect_language": prefs.auto_detect_language if prefs else True,
            "slang_adaptation_enabled": prefs.slang_adaptation_enabled if prefs else True,
            "memory_consent_enabled": prefs.memory_consent_enabled if prefs else False,
            "store_raw_audio": False,
            "favourite_games": prefs.favourite_games if prefs else [],
            "external_ai_disclosure_ack": prefs.external_ai_disclosure_ack if prefs else False,
        },
        "companion": {
            "companion_name": companion.companion_name if companion else "Nova",
            "personality_preset": companion.personality_preset if companion else "best_friend",
            "humor_level": companion.humor_level if companion else 0.75,
            "warmth_level": companion.warmth_level if companion else 0.85,
            "sarcasm_level": companion.sarcasm_level if companion else 0.35,
            "teasing_enabled": companion.teasing_enabled if companion else True,
            "energy_level": companion.energy_level if companion else 0.75,
            "formality_level": companion.formality_level if companion else 0.2,
            "detected_language": companion.detected_language if companion else "en",
            "manual_language_override": companion.manual_language_override if companion else None,
            "learned_slang_terms": companion.learned_slang_terms if companion else [],
            "speaking_style_notes": companion.speaking_style_notes if companion else "",
        },
        "voice": {
            "provider": voice.provider if voice else "openai_realtime",
            "voice_id": voice.voice_id if voice else "coral",
            "speaking_rate": voice.speaking_rate if voice else 1.0,
            "pitch": voice.pitch if voice else 1.0,
            "barge_in_enabled": voice.barge_in_enabled if voice else True,
            "auto_reconnect": voice.auto_reconnect if voice else True,
            "noise_suppression": voice.noise_suppression if voice else True,
        },
        "music": {
            "preferred_genres": music.preferred_genres if music else [],
            "preferred_languages": music.preferred_languages if music else [],
            "preferred_styles": music.preferred_styles if music else [],
            "companion_suggestions_enabled": music.companion_suggestions_enabled if music else True,
        },
    }


@router.put("")
def update_profile(payload: ProfileUpdateRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if payload.preferred_name is not None:
        user.preferred_name = moderate_user_text(payload.preferred_name, "preferred name")
        avatar = db.query(CharacterProfile).filter(CharacterProfile.user_id == user.id, CharacterProfile.role == "avatar").first()
        if avatar:
            avatar.name = user.preferred_name
    if payload.nickname is not None:
        user.nickname = moderate_user_text(payload.nickname, "nickname") if payload.nickname else None
    if payload.profile_picture_url is not None:
        user.profile_picture_url = payload.profile_picture_url[:512]
    if payload.companion_name is not None:
        cname = moderate_user_text(payload.companion_name, "companion name")
        comp = db.query(AICompanionProfile).filter(AICompanionProfile.user_id == user.id).first()
        if comp:
            comp.companion_name = cname
        buddy = db.query(CharacterProfile).filter(CharacterProfile.user_id == user.id, CharacterProfile.role == "buddy").first()
        if buddy:
            buddy.name = cname
    db.commit()
    return get_full_profile(user, db)


@router.post("/onboarding")
def complete_onboarding(payload: OnboardingRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    user.preferred_name = moderate_user_text(payload.preferred_name, "preferred name")
    user.nickname = moderate_user_text(payload.nickname, "nickname") if payload.nickname else None
    user.onboarding_completed = True

    cname = moderate_user_text(payload.companion_name, "companion name")
    comp = db.query(AICompanionProfile).filter(AICompanionProfile.user_id == user.id).first()
    if comp:
        comp.companion_name = cname
        comp.personality_preset = payload.personality_preset
        comp.detected_language = payload.primary_language

    prefs = db.query(UserPreference).filter(UserPreference.user_id == user.id).first()
    if prefs:
        prefs.primary_language = payload.primary_language
        prefs.theme = payload.theme
        prefs.memory_consent_enabled = payload.memory_consent_enabled
        prefs.external_ai_disclosure_ack = payload.external_ai_disclosure_ack

    voice = db.query(VoicePreference).filter(VoicePreference.user_id == user.id).first()
    if voice:
        voice.voice_id = payload.voice_id

    music = db.query(MusicPreference).filter(MusicPreference.user_id == user.id).first()
    if music and payload.preferred_genres:
        music.preferred_genres = payload.preferred_genres

    avatar = db.query(CharacterProfile).filter(CharacterProfile.user_id == user.id, CharacterProfile.role == "avatar").first()
    if avatar:
        avatar.name = user.preferred_name
    buddy = db.query(CharacterProfile).filter(CharacterProfile.user_id == user.id, CharacterProfile.role == "buddy").first()
    if buddy:
        buddy.name = cname

    # Only save naming memories when explicit consent is granted
    if payload.memory_consent_enabled:
        for k, v in (("Preferred name", user.preferred_name), ("Companion name", cname), ("Primary language", payload.primary_language)):
            existing = db.query(ApprovedMemory).filter(ApprovedMemory.user_id == user.id, ApprovedMemory.key == k).first()
            if existing:
                existing.value = v
            else:
                db.add(ApprovedMemory(user_id=user.id, category="name", key=k, value=v, source="onboarding", consent_granted=True, is_enabled=True))

    db.commit()
    return get_full_profile(user, db)


@router.put("/preferences")
def update_preferences(payload: PreferencesUpdateRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    prefs = db.query(UserPreference).filter(UserPreference.user_id == user.id).first()
    if not prefs:
        prefs = UserPreference(user_id=user.id)
        db.add(prefs)
    for field in ("theme", "primary_language", "auto_detect_language", "slang_adaptation_enabled", "memory_consent_enabled", "favourite_games", "external_ai_disclosure_ack"):
        val = getattr(payload, field)
        if val is not None:
            setattr(prefs, field, val)
    db.commit()
    return get_full_profile(user, db)


@router.put("/companion")
def update_companion(payload: CompanionUpdateRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    comp = db.query(AICompanionProfile).filter(AICompanionProfile.user_id == user.id).first()
    if not comp:
        comp = AICompanionProfile(user_id=user.id)
        db.add(comp)
    if payload.companion_name is not None:
        comp.companion_name = moderate_user_text(payload.companion_name, "companion name")
        buddy = db.query(CharacterProfile).filter(CharacterProfile.user_id == user.id, CharacterProfile.role == "buddy").first()
        if buddy:
            buddy.name = comp.companion_name
    for field in ("personality_preset", "humor_level", "warmth_level", "sarcasm_level", "teasing_enabled", "energy_level", "formality_level", "manual_language_override", "speaking_style_notes"):
        val = getattr(payload, field)
        if val is not None:
            setattr(comp, field, val)
    db.commit()
    return get_full_profile(user, db)


@router.put("/voice")
def update_voice_preferences(payload: VoicePreferenceUpdateRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    voice = db.query(VoicePreference).filter(VoicePreference.user_id == user.id).first()
    if not voice:
        voice = VoicePreference(user_id=user.id)
        db.add(voice)
    for field in ("provider", "voice_id", "speaking_rate", "pitch", "barge_in_enabled", "auto_reconnect", "noise_suppression"):
        val = getattr(payload, field)
        if val is not None:
            setattr(voice, field, val)
    db.commit()
    return get_full_profile(user, db)
