from __future__ import annotations

import re
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import (
    AICompanionProfile,
    CharacterAppearance,
    CharacterProfile,
    MusicPreference,
    User,
    UserPreference,
    VoicePreference,
)
from app.schemas import LoginRequest, RefreshRequest, RegisterRequest, TokenResponse
from app.security import (
    create_token,
    decode_token,
    get_current_user,
    hash_password,
    moderate_user_text,
    verify_password,
)

router = APIRouter(prefix="/api/auth", tags=["Authentication"])

_EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def _serialize_user(user: User, db: Session) -> dict:
    companion = db.query(AICompanionProfile).filter(AICompanionProfile.user_id == user.id).first()
    prefs = db.query(UserPreference).filter(UserPreference.user_id == user.id).first()
    voice = db.query(VoicePreference).filter(VoicePreference.user_id == user.id).first()
    return {
        "id": user.id,
        "email": user.email,
        "username": user.username,
        "preferred_name": user.preferred_name,
        "nickname": user.nickname,
        "profile_picture_url": user.profile_picture_url,
        "onboarding_completed": user.onboarding_completed,
        "companion_name": companion.companion_name if companion else "Nova",
        "primary_language": prefs.primary_language if prefs else "en",
        "theme": prefs.theme if prefs else "dark",
        "memory_consent_enabled": prefs.memory_consent_enabled if prefs else False,
        "voice_id": voice.voice_id if voice else "coral",
        "created_at": user.created_at.isoformat() if user.created_at else None,
    }


def _default_appearance(role: str) -> dict:
    if role == "buddy":
        return {
            "face_params": {
                "skinTone": "#d8a484", "undertone": "warm", "skinTexture": 0.3,
                "faceShape": "oval", "eyeShape": "almond", "eyeColor": "#4f46e5",
                "eyeSize": 0.56, "eyebrowStyle": "arched", "noseSize": 0.46,
                "lipFullness": 0.62, "jawline": 0.52, "cheeks": 0.58, "chin": 0.48,
                "freckles": 0.15, "beautyMark": True,
            },
            "body_params": {"height": 1.02, "build": "athletic", "shoulderWidth": 0.52, "waistWidth": 0.46, "hipWidth": 0.52},
            "hair_params": {"style": "wavy_long", "color": "#2b1c15", "highlightColor": "#9333ea", "highlightStrength": 0.35, "accessory": "none"},
            "makeup_params": {"preset": "natural", "foundation": 0.25, "blush": 0.35, "highlighter": 0.35, "contour": 0.25, "eyeshadow": 0.2, "eyeshadowColor": "#a855f7", "eyeliner": 0.35, "mascara": 0.4, "lipstickColor": "#c0626e", "lipstickOpacity": 0.45, "lipGloss": 0.5},
            "outfit_params": {"top": "oversized-hoodie", "topColor": "#4338ca", "topSecondary": "#ec4899", "topPattern": "ombre", "topFabric": "fleece", "bottom": "wide-leg-jeans", "bottomColor": "#1e3a5f", "dress": None, "outerwear": None, "footwear": "chunky-sneakers", "footwearColor": "#f8fafc", "accessories": ["studio-headphones", "hoop-earrings"]},
        }
    return {
        "face_params": {
            "skinTone": "#c68e6c", "undertone": "golden", "skinTexture": 0.25,
            "faceShape": "heart", "eyeShape": "round", "eyeColor": "#4a2c1b",
            "eyeSize": 0.54, "eyebrowStyle": "soft", "noseSize": 0.48,
            "lipFullness": 0.58, "jawline": 0.48, "cheeks": 0.54, "chin": 0.46,
            "freckles": 0.22, "beautyMark": False,
        },
        "body_params": {"height": 1.0, "build": "balanced", "shoulderWidth": 0.5, "waistWidth": 0.45, "hipWidth": 0.54},
        "hair_params": {"style": "layered", "color": "#1c1917", "highlightColor": "#b45309", "highlightStrength": 0.25, "accessory": "hairband"},
        "makeup_params": {"preset": "glam", "foundation": 0.3, "blush": 0.4, "highlighter": 0.45, "contour": 0.3, "eyeshadow": 0.3, "eyeshadowColor": "#f472b6", "eyeliner": 0.4, "mascara": 0.5, "lipstickColor": "#b94a5e", "lipstickOpacity": 0.55, "lipGloss": 0.6},
        "outfit_params": {"top": "silk-blouse", "topColor": "#f5ebe0", "topSecondary": "#d5bdaf", "topPattern": "solid", "topFabric": "silk", "bottom": "pleated-trousers", "bottomColor": "#334155", "dress": None, "outerwear": "oversized-blazer", "outerwearColor": "#27272a", "footwear": "penny-loafers", "footwearColor": "#3f2e21", "accessories": ["pearl-necklace", "smart-watch"]},
    }


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    email = payload.email.strip().lower()
    if not _EMAIL_RE.match(email):
        raise HTTPException(status_code=400, detail="Please enter a valid email address.")
    username = moderate_user_text(payload.username.lower(), "username")
    if not re.match(r"^[a-z0-9_.-]{3,40}$", username):
        raise HTTPException(status_code=400, detail="Username may only contain letters, numbers, _, ., and -.")

    if db.query(User).filter(User.email == email).first():
        raise HTTPException(status_code=409, detail="An account with this email already exists.")
    if db.query(User).filter(User.username == username).first():
        raise HTTPException(status_code=409, detail="That username is already taken.")

    preferred_name = moderate_user_text(payload.preferred_name, "preferred name")
    companion_name = moderate_user_text(payload.companion_name, "companion name")

    user = User(
        email=email,
        username=username,
        password_hash=hash_password(payload.password),
        preferred_name=preferred_name,
        onboarding_completed=False,
    )
    db.add(user)
    db.flush()

    db.add(UserPreference(user_id=user.id, theme="dark", primary_language="en", memory_consent_enabled=False, store_raw_audio=False))
    db.add(AICompanionProfile(user_id=user.id, companion_name=companion_name))
    db.add(VoicePreference(user_id=user.id, provider="openai_realtime", voice_id="coral"))
    db.add(MusicPreference(user_id=user.id, preferred_genres=["Pop", "Indie", "Lo-fi"], preferred_languages=["English"]))

    for role, cname in (("avatar", preferred_name), ("buddy", companion_name)):
        char = CharacterProfile(user_id=user.id, role=role, name=cname, is_active=True)
        db.add(char)
        db.flush()
        db.add(CharacterAppearance(character_id=char.id, **_default_appearance(role)))

    db.commit()
    db.refresh(user)

    return TokenResponse(
        access_token=create_token(user.id, "access"),
        refresh_token=create_token(user.id, "refresh"),
        user=_serialize_user(user, db),
    )


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    identifier = payload.email.strip().lower()
    user = db.query(User).filter((User.email == identifier) | (User.username == identifier)).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email/username or password.")
    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Account is disabled.")

    return TokenResponse(
        access_token=create_token(user.id, "access"),
        refresh_token=create_token(user.id, "refresh"),
        user=_serialize_user(user, db),
    )


@router.post("/refresh", response_model=TokenResponse)
def refresh_tokens(payload: RefreshRequest, db: Session = Depends(get_db)):
    claims = decode_token(payload.refresh_token, expected_type="refresh")
    user = db.query(User).filter(User.id == claims.get("sub"), User.is_active.is_(True)).first()
    if not user:
        raise HTTPException(status_code=401, detail="User not found.")
    return TokenResponse(
        access_token=create_token(user.id, "access"),
        refresh_token=create_token(user.id, "refresh"),
        user=_serialize_user(user, db),
    )


@router.get("/me")
def get_me(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return _serialize_user(current_user, db)


@router.delete("/account")
def delete_account(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Permanently delete the user account and all cascading personal data."""
    db.delete(current_user)
    db.commit()
    return {"deleted": True, "message": "Your account and all associated data have been permanently deleted."}
