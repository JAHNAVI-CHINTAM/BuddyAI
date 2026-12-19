from __future__ import annotations

from datetime import datetime
from typing import Any, Dict, List, Optional

from pydantic import BaseModel, Field


# --- Auth ---
class RegisterRequest(BaseModel):
    email: str = Field(..., min_length=5, max_length=255)
    username: str = Field(..., min_length=3, max_length=40)
    password: str = Field(..., min_length=8, max_length=128)
    preferred_name: str = Field(default="Friend", min_length=1, max_length=80)
    companion_name: str = Field(default="Nova", min_length=1, max_length=80)


class LoginRequest(BaseModel):
    email: str = Field(..., min_length=3, max_length=255)
    password: str = Field(..., min_length=1, max_length=128)


class RefreshRequest(BaseModel):
    refresh_token: str


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    user: Dict[str, Any]


# --- Profile & Onboarding ---
class ProfileUpdateRequest(BaseModel):
    preferred_name: Optional[str] = Field(None, min_length=1, max_length=80)
    nickname: Optional[str] = Field(None, max_length=80)
    profile_picture_url: Optional[str] = Field(None, max_length=512)
    companion_name: Optional[str] = Field(None, min_length=1, max_length=80)


class OnboardingRequest(BaseModel):
    preferred_name: str = Field(..., min_length=1, max_length=80)
    nickname: Optional[str] = Field(None, max_length=80)
    companion_name: str = Field(..., min_length=1, max_length=80)
    primary_language: str = Field(default="en", max_length=40)
    voice_id: str = Field(default="coral", max_length=60)
    personality_preset: str = Field(default="best_friend", max_length=40)
    preferred_genres: List[str] = Field(default_factory=list)
    memory_consent_enabled: bool = False
    external_ai_disclosure_ack: bool = False
    theme: str = Field(default="dark", max_length=20)


class PreferencesUpdateRequest(BaseModel):
    theme: Optional[str] = None
    primary_language: Optional[str] = None
    auto_detect_language: Optional[bool] = None
    slang_adaptation_enabled: Optional[bool] = None
    memory_consent_enabled: Optional[bool] = None
    favourite_games: Optional[List[str]] = None
    external_ai_disclosure_ack: Optional[bool] = None


class CompanionUpdateRequest(BaseModel):
    companion_name: Optional[str] = Field(None, min_length=1, max_length=80)
    personality_preset: Optional[str] = None
    humor_level: Optional[float] = Field(None, ge=0.0, le=1.0)
    warmth_level: Optional[float] = Field(None, ge=0.0, le=1.0)
    sarcasm_level: Optional[float] = Field(None, ge=0.0, le=1.0)
    teasing_enabled: Optional[bool] = None
    energy_level: Optional[float] = Field(None, ge=0.0, le=1.0)
    formality_level: Optional[float] = Field(None, ge=0.0, le=1.0)
    manual_language_override: Optional[str] = None
    speaking_style_notes: Optional[str] = None


class VoicePreferenceUpdateRequest(BaseModel):
    provider: Optional[str] = None
    voice_id: Optional[str] = None
    speaking_rate: Optional[float] = Field(None, ge=0.7, le=1.4)
    pitch: Optional[float] = Field(None, ge=0.7, le=1.4)
    barge_in_enabled: Optional[bool] = None
    auto_reconnect: Optional[bool] = None
    noise_suppression: Optional[bool] = None


# --- Characters ---
class CharacterUpsertRequest(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=80)
    role: str = Field(default="avatar", pattern="^(avatar|buddy)$")
    pose: Optional[str] = None
    expression: Optional[str] = None
    external_glb_url: Optional[str] = None
    face_params: Optional[Dict[str, Any]] = None
    body_params: Optional[Dict[str, Any]] = None
    hair_params: Optional[Dict[str, Any]] = None
    makeup_params: Optional[Dict[str, Any]] = None
    outfit_params: Optional[Dict[str, Any]] = None


# --- Fashion & Designer ---
class CustomOutfitCreateRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    base_item_slug: str = Field(..., min_length=1, max_length=100)
    layer_slot: str = Field(default="top")
    primary_color: str = Field(default="#ec4899")
    secondary_color: str = Field(default="#1e1b4b")
    accent_color: str = Field(default="#f59e0b")
    pattern: str = Field(default="solid")
    fabric: str = Field(default="silk")
    sleeve_style: str = Field(default="short")
    neckline: str = Field(default="crew")
    garment_length: str = Field(default="regular")
    embellishments: List[str] = Field(default_factory=list)
    embroidery_style: str = Field(default="none")
    inspiration_image_url: Optional[str] = None
    design_payload: Dict[str, Any] = Field(default_factory=dict)


class SavedWardrobeCreateRequest(BaseModel):
    outfit_name: str = Field(..., min_length=1, max_length=120)
    character_role: str = Field(default="avatar")
    aesthetic: str = Field(default="custom")
    outfit_snapshot: Dict[str, Any] = Field(default_factory=dict)
    is_favourite: bool = False


# --- Memory (Consent-based) ---
class MemoryCreateRequest(BaseModel):
    category: str = Field(default="preference")
    key: str = Field(..., min_length=1, max_length=80)
    value: str = Field(..., min_length=1, max_length=500)
    consent_granted: bool = Field(...)
    source: str = Field(default="user_entered")


class MemoryUpdateRequest(BaseModel):
    key: Optional[str] = Field(None, min_length=1, max_length=80)
    value: Optional[str] = Field(None, min_length=1, max_length=500)
    category: Optional[str] = None
    is_enabled: Optional[bool] = None


# --- Voice ---
class VoiceTurnRequest(BaseModel):
    transcript: str = Field(..., min_length=1, max_length=2000)
    detected_language: Optional[str] = None
    session_mood: Optional[str] = None
    context_hint: Optional[str] = None
    recent_turns: List[Dict[str, str]] = Field(default_factory=list)


class VoiceLanguageCorrectionRequest(BaseModel):
    language_code: str = Field(..., min_length=2, max_length=40)


# --- Music ---
class MusicPreferencesUpdateRequest(BaseModel):
    preferred_genres: Optional[List[str]] = None
    preferred_languages: Optional[List[str]] = None
    preferred_styles: Optional[List[str]] = None
    companion_suggestions_enabled: Optional[bool] = None


class FavouriteSongRequest(BaseModel):
    track_id: str
    title: str
    artist: str
    mood: Optional[str] = None
    genre: Optional[str] = None
    language: Optional[str] = None
    artwork_url: Optional[str] = None
    provider: str = "curated"
    playable_in_app: bool = False
    external_url: Optional[str] = None


class FavouriteArtistRequest(BaseModel):
    artist_name: str
    genre: Optional[str] = None
    language: Optional[str] = None


class PlaylistCreateRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    mood: Optional[str] = None
    description: Optional[str] = None
    tracks: List[Dict[str, Any]] = Field(default_factory=list)


class MusicFeedbackRequest(BaseModel):
    track_id: str
    mood: Optional[str] = None
    rating: str = Field(..., pattern="^(like|dislike|skip|played)$")


# --- Games ---
class CreateRoomRequest(BaseModel):
    game_type: str = Field(..., min_length=2, max_length=50)
    mode: str = Field(default="online", pattern="^(ai|local|online)$")
    is_private: bool = True
    max_players: int = Field(default=2, ge=1, le=6)


class RecordGameSessionRequest(BaseModel):
    game_type: str
    mode: str = "ai"
    result: str = Field(..., pattern="^(win|loss|draw)$")
    score: int = 0
    opponent_name: str = "AI Companion"
    duration_seconds: int = 0
    room_code: Optional[str] = None


class InviteRequest(BaseModel):
    recipient_email: Optional[str] = None
    recipient_user_id: Optional[str] = None
    room_code: Optional[str] = None
    invitation_type: str = Field(default="game_room", pattern="^(game_room|friend)$")
