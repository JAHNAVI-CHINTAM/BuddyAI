from __future__ import annotations

import uuid
from datetime import datetime, timezone

from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    JSON,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import relationship

from app.database import Base


def _uuid() -> str:
    return str(uuid.uuid4())


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


# 1. users
class User(Base):
    __tablename__ = "users"

    id = Column(String(36), primary_key=True, default=_uuid)
    email = Column(String(255), unique=True, nullable=False, index=True)
    username = Column(String(64), unique=True, nullable=False, index=True)
    password_hash = Column(String(512), nullable=False)
    preferred_name = Column(String(80), nullable=False, default="Friend")
    nickname = Column(String(80), nullable=True)
    profile_picture_url = Column(String(512), nullable=True)
    is_active = Column(Boolean, nullable=False, default=True)
    onboarding_completed = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime(timezone=True), nullable=False, default=_utcnow)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=_utcnow, onupdate=_utcnow)

    preferences = relationship("UserPreference", back_populates="user", uselist=False, cascade="all, delete-orphan")
    companion_profile = relationship("AICompanionProfile", back_populates="user", uselist=False, cascade="all, delete-orphan")
    voice_preferences = relationship("VoicePreference", back_populates="user", uselist=False, cascade="all, delete-orphan")
    music_preferences = relationship("MusicPreference", back_populates="user", uselist=False, cascade="all, delete-orphan")
    characters = relationship("CharacterProfile", back_populates="user", cascade="all, delete-orphan")
    approved_memories = relationship("ApprovedMemory", back_populates="user", cascade="all, delete-orphan")
    custom_outfits = relationship("CustomOutfitDesign", back_populates="user", cascade="all, delete-orphan")
    saved_wardrobes = relationship("SavedWardrobe", back_populates="user", cascade="all, delete-orphan")
    favourite_artists = relationship("FavouriteArtist", back_populates="user", cascade="all, delete-orphan")
    favourite_songs = relationship("FavouriteSong", back_populates="user", cascade="all, delete-orphan")
    playlists = relationship("MusicPlaylist", back_populates="user", cascade="all, delete-orphan")
    music_feedback = relationship("MusicFeedback", back_populates="user", cascade="all, delete-orphan")


# 2. user_preferences
class UserPreference(Base):
    __tablename__ = "user_preferences"

    id = Column(String(36), primary_key=True, default=_uuid)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    theme = Column(String(20), nullable=False, default="dark")  # light | dark | system
    primary_language = Column(String(40), nullable=False, default="en")
    auto_detect_language = Column(Boolean, nullable=False, default=True)
    slang_adaptation_enabled = Column(Boolean, nullable=False, default=True)
    memory_consent_enabled = Column(Boolean, nullable=False, default=False)
    store_raw_audio = Column(Boolean, nullable=False, default=False)  # Strictly False by default
    favourite_games = Column(JSON, nullable=False, default=list)
    external_ai_disclosure_ack = Column(Boolean, nullable=False, default=False)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=_utcnow, onupdate=_utcnow)

    user = relationship("User", back_populates="preferences")


# 3. character_profiles (both "avatar" = My Avatar and "buddy" = My Buddy)
class CharacterProfile(Base):
    __tablename__ = "character_profiles"
    __table_args__ = (
        Index("ix_character_profiles_user_role", "user_id", "role"),
    )

    id = Column(String(36), primary_key=True, default=_uuid)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    role = Column(String(20), nullable=False, default="avatar")  # avatar | buddy
    name = Column(String(80), nullable=False)
    is_active = Column(Boolean, nullable=False, default=True)
    pose = Column(String(40), nullable=False, default="relaxed")
    expression = Column(String(40), nullable=False, default="smile")
    external_glb_url = Column(String(512), nullable=True)  # Ready for Blender/GLTF rigs
    created_at = Column(DateTime(timezone=True), nullable=False, default=_utcnow)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=_utcnow, onupdate=_utcnow)

    user = relationship("User", back_populates="characters")
    appearance = relationship("CharacterAppearance", back_populates="character", uselist=False, cascade="all, delete-orphan")


# 4. character_appearance (stores parameters & asset refs, never duplicate 3D meshes)
class CharacterAppearance(Base):
    __tablename__ = "character_appearance"

    id = Column(String(36), primary_key=True, default=_uuid)
    character_id = Column(String(36), ForeignKey("character_profiles.id", ondelete="CASCADE"), unique=True, nullable=False)
    face_params = Column(JSON, nullable=False, default=dict)
    body_params = Column(JSON, nullable=False, default=dict)
    hair_params = Column(JSON, nullable=False, default=dict)
    makeup_params = Column(JSON, nullable=False, default=dict)
    outfit_params = Column(JSON, nullable=False, default=dict)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=_utcnow, onupdate=_utcnow)

    character = relationship("CharacterProfile", back_populates="appearance")


# 5. ai_companion_profiles
class AICompanionProfile(Base):
    __tablename__ = "ai_companion_profiles"

    id = Column(String(36), primary_key=True, default=_uuid)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    companion_name = Column(String(80), nullable=False, default="Nova")
    personality_preset = Column(String(40), nullable=False, default="best_friend")
    humor_level = Column(Float, nullable=False, default=0.75)
    warmth_level = Column(Float, nullable=False, default=0.85)
    sarcasm_level = Column(Float, nullable=False, default=0.35)
    teasing_enabled = Column(Boolean, nullable=False, default=True)
    energy_level = Column(Float, nullable=False, default=0.75)
    formality_level = Column(Float, nullable=False, default=0.2)
    detected_language = Column(String(40), nullable=False, default="en")
    manual_language_override = Column(String(40), nullable=True)
    learned_slang_terms = Column(JSON, nullable=False, default=list)
    speaking_style_notes = Column(Text, nullable=True)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=_utcnow, onupdate=_utcnow)

    user = relationship("User", back_populates="companion_profile")


# 6. voice_preferences
class VoicePreference(Base):
    __tablename__ = "voice_preferences"

    id = Column(String(36), primary_key=True, default=_uuid)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    provider = Column(String(40), nullable=False, default="openai_realtime")  # openai_realtime | browser_fallback
    voice_id = Column(String(60), nullable=False, default="coral")
    speaking_rate = Column(Float, nullable=False, default=1.0)
    pitch = Column(Float, nullable=False, default=1.0)
    barge_in_enabled = Column(Boolean, nullable=False, default=True)
    auto_reconnect = Column(Boolean, nullable=False, default=True)
    noise_suppression = Column(Boolean, nullable=False, default=True)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=_utcnow, onupdate=_utcnow)

    user = relationship("User", back_populates="voice_preferences")


# 7. approved_memories (strictly consent-based!)
class ApprovedMemory(Base):
    __tablename__ = "approved_memories"
    __table_args__ = (
        Index("ix_approved_memories_user_active", "user_id", "is_enabled"),
    )

    id = Column(String(36), primary_key=True, default=_uuid)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    category = Column(String(40), nullable=False, default="preference")  # name | language | music | activity | style | style_note
    key = Column(String(80), nullable=False)
    value = Column(Text, nullable=False)
    source = Column(String(40), nullable=False, default="user_entered")  # user_entered | voice_approved | onboarding
    consent_granted = Column(Boolean, nullable=False, default=True)
    is_enabled = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=_utcnow)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=_utcnow, onupdate=_utcnow)

    user = relationship("User", back_populates="approved_memories")


# 8. clothing_categories
class ClothingCategory(Base):
    __tablename__ = "clothing_categories"

    id = Column(String(36), primary_key=True, default=_uuid)
    slug = Column(String(60), unique=True, nullable=False, index=True)
    name = Column(String(80), nullable=False)
    description = Column(Text, nullable=True)
    sort_order = Column(Integer, nullable=False, default=0)

    items = relationship("ClothingItem", back_populates="category", cascade="all, delete-orphan")


# 9. clothing_items
class ClothingItem(Base):
    __tablename__ = "clothing_items"
    __table_args__ = (
        Index("ix_clothing_items_cat_aesthetic", "category_id", "aesthetic"),
    )

    id = Column(String(36), primary_key=True, default=_uuid)
    slug = Column(String(100), unique=True, nullable=False, index=True)
    category_id = Column(String(36), ForeignKey("clothing_categories.id", ondelete="CASCADE"), nullable=False)
    name = Column(String(120), nullable=False)
    sub_type = Column(String(60), nullable=False)
    aesthetic = Column(String(60), nullable=False, default="casual")
    default_color = Column(String(20), nullable=False, default="#6366f1")
    secondary_color = Column(String(20), nullable=True)
    fabric = Column(String(40), nullable=False, default="cotton")
    pattern = Column(String(40), nullable=False, default="solid")
    silhouette = Column(String(40), nullable=False, default="regular")
    layer_slot = Column(String(40), nullable=False, default="top")  # top | bottom | dress | indian | outerwear | footwear
    asset_ref = Column(String(255), nullable=True)  # Future GLTF/GLB garment mesh reference
    tags = Column(JSON, nullable=False, default=list)
    is_featured = Column(Boolean, nullable=False, default=False)

    category = relationship("ClothingCategory", back_populates="items")


# 10. accessories
class Accessory(Base):
    __tablename__ = "accessories"

    id = Column(String(36), primary_key=True, default=_uuid)
    slug = Column(String(100), unique=True, nullable=False, index=True)
    name = Column(String(120), nullable=False)
    accessory_type = Column(String(60), nullable=False)  # glasses | sunglasses | jewellery | bag | headwear | scarf | belt | audio | gloves
    slot = Column(String(40), nullable=False)
    default_color = Column(String(20), nullable=False, default="#eab308")
    material = Column(String(40), nullable=False, default="metallic")
    aesthetic = Column(String(60), nullable=False, default="minimalist")
    asset_ref = Column(String(255), nullable=True)


# 11. custom_outfit_designs
class CustomOutfitDesign(Base):
    __tablename__ = "custom_outfit_designs"

    id = Column(String(36), primary_key=True, default=_uuid)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(120), nullable=False)
    base_item_slug = Column(String(100), nullable=False)
    layer_slot = Column(String(40), nullable=False, default="top")
    primary_color = Column(String(20), nullable=False, default="#ec4899")
    secondary_color = Column(String(20), nullable=False, default="#1e1b4b")
    accent_color = Column(String(20), nullable=False, default="#f59e0b")
    pattern = Column(String(40), nullable=False, default="solid")
    fabric = Column(String(40), nullable=False, default="silk")
    sleeve_style = Column(String(40), nullable=False, default="short")
    neckline = Column(String(40), nullable=False, default="crew")
    garment_length = Column(String(40), nullable=False, default="regular")
    embellishments = Column(JSON, nullable=False, default=list)
    embroidery_style = Column(String(40), nullable=False, default="none")
    inspiration_image_url = Column(String(512), nullable=True)
    design_payload = Column(JSON, nullable=False, default=dict)
    created_at = Column(DateTime(timezone=True), nullable=False, default=_utcnow)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=_utcnow, onupdate=_utcnow)

    user = relationship("User", back_populates="custom_outfits")


# 12. saved_wardrobes (complete saved outfit ensembles)
class SavedWardrobe(Base):
    __tablename__ = "saved_wardrobes"

    id = Column(String(36), primary_key=True, default=_uuid)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    character_role = Column(String(20), nullable=False, default="avatar")  # avatar | buddy | both
    outfit_name = Column(String(120), nullable=False)
    aesthetic = Column(String(60), nullable=False, default="custom")
    outfit_snapshot = Column(JSON, nullable=False, default=dict)
    is_favourite = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime(timezone=True), nullable=False, default=_utcnow)

    user = relationship("User", back_populates="saved_wardrobes")


# 13. music_preferences
class MusicPreference(Base):
    __tablename__ = "music_preferences"

    id = Column(String(36), primary_key=True, default=_uuid)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    preferred_genres = Column(JSON, nullable=False, default=list)
    preferred_languages = Column(JSON, nullable=False, default=list)
    preferred_styles = Column(JSON, nullable=False, default=list)
    companion_suggestions_enabled = Column(Boolean, nullable=False, default=True)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=_utcnow, onupdate=_utcnow)

    user = relationship("User", back_populates="music_preferences")


# 14. favourite_artists
class FavouriteArtist(Base):
    __tablename__ = "favourite_artists"
    __table_args__ = (UniqueConstraint("user_id", "artist_name", name="uq_fav_artist_user_name"),)

    id = Column(String(36), primary_key=True, default=_uuid)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    artist_name = Column(String(120), nullable=False)
    genre = Column(String(60), nullable=True)
    language = Column(String(40), nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=_utcnow)

    user = relationship("User", back_populates="favourite_artists")


# 15. favourite_songs
class FavouriteSong(Base):
    __tablename__ = "favourite_songs"
    __table_args__ = (UniqueConstraint("user_id", "track_id", name="uq_fav_song_user_track"),)

    id = Column(String(36), primary_key=True, default=_uuid)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    track_id = Column(String(120), nullable=False)
    title = Column(String(200), nullable=False)
    artist = Column(String(160), nullable=False)
    mood = Column(String(40), nullable=True)
    genre = Column(String(60), nullable=True)
    language = Column(String(40), nullable=True)
    artwork_url = Column(String(512), nullable=True)
    provider = Column(String(40), nullable=False, default="curated")
    playable_in_app = Column(Boolean, nullable=False, default=False)
    external_url = Column(String(512), nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=_utcnow)

    user = relationship("User", back_populates="favourite_songs")


# 16. music_playlists
class MusicPlaylist(Base):
    __tablename__ = "music_playlists"

    id = Column(String(36), primary_key=True, default=_uuid)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(120), nullable=False)
    mood = Column(String(40), nullable=True)
    description = Column(Text, nullable=True)
    tracks = Column(JSON, nullable=False, default=list)
    created_at = Column(DateTime(timezone=True), nullable=False, default=_utcnow)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=_utcnow, onupdate=_utcnow)

    user = relationship("User", back_populates="playlists")


# 17. music_feedback
class MusicFeedback(Base):
    __tablename__ = "music_feedback"

    id = Column(String(36), primary_key=True, default=_uuid)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    track_id = Column(String(120), nullable=False)
    mood = Column(String(40), nullable=True)
    rating = Column(String(20), nullable=False)  # like | dislike | skip | played
    created_at = Column(DateTime(timezone=True), nullable=False, default=_utcnow)

    user = relationship("User", back_populates="music_feedback")


# 18. multiplayer_rooms
class MultiplayerRoom(Base):
    __tablename__ = "multiplayer_rooms"

    id = Column(String(36), primary_key=True, default=_uuid)
    room_code = Column(String(12), unique=True, nullable=False, index=True)
    game_type = Column(String(50), nullable=False, index=True)
    mode = Column(String(20), nullable=False, default="online")  # ai | local | online
    host_user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    is_private = Column(Boolean, nullable=False, default=True)
    status = Column(String(20), nullable=False, default="waiting")  # waiting | active | finished
    max_players = Column(Integer, nullable=False, default=2)
    players = Column(JSON, nullable=False, default=list)
    state_json = Column(JSON, nullable=False, default=dict)
    created_at = Column(DateTime(timezone=True), nullable=False, default=_utcnow)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=_utcnow, onupdate=_utcnow)

    sessions = relationship("GameSession", back_populates="room", cascade="all, delete-orphan")


# 19. game_sessions
class GameSession(Base):
    __tablename__ = "game_sessions"

    id = Column(String(36), primary_key=True, default=_uuid)
    room_id = Column(String(36), ForeignKey("multiplayer_rooms.id", ondelete="CASCADE"), nullable=True, index=True)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    game_type = Column(String(50), nullable=False, index=True)
    mode = Column(String(20), nullable=False, default="ai")
    result = Column(String(20), nullable=False, default="in_progress")  # win | loss | draw | in_progress
    score = Column(Integer, nullable=False, default=0)
    opponent_name = Column(String(80), nullable=False, default="AI Companion")
    duration_seconds = Column(Integer, nullable=False, default=0)
    started_at = Column(DateTime(timezone=True), nullable=False, default=_utcnow)
    ended_at = Column(DateTime(timezone=True), nullable=True)

    room = relationship("MultiplayerRoom", back_populates="sessions")
    events = relationship("GameEvent", back_populates="session", cascade="all, delete-orphan")


# 20. game_events
class GameEvent(Base):
    __tablename__ = "game_events"

    id = Column(String(36), primary_key=True, default=_uuid)
    session_id = Column(String(36), ForeignKey("game_sessions.id", ondelete="CASCADE"), nullable=False, index=True)
    actor_id = Column(String(64), nullable=False)
    event_type = Column(String(50), nullable=False)
    payload = Column(JSON, nullable=False, default=dict)
    created_at = Column(DateTime(timezone=True), nullable=False, default=_utcnow)

    session = relationship("GameSession", back_populates="events")


# 21. friends
class Friend(Base):
    __tablename__ = "friends"
    __table_args__ = (UniqueConstraint("user_id", "friend_user_id", name="uq_friend_pair"),)

    id = Column(String(36), primary_key=True, default=_uuid)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    friend_user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    status = Column(String(20), nullable=False, default="pending")  # pending | accepted | blocked
    created_at = Column(DateTime(timezone=True), nullable=False, default=_utcnow)


# 22. invitations
class Invitation(Base):
    __tablename__ = "invitations"

    id = Column(String(36), primary_key=True, default=_uuid)
    sender_user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    recipient_user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=True, index=True)
    recipient_email = Column(String(255), nullable=True)
    room_code = Column(String(12), nullable=True)
    invitation_type = Column(String(30), nullable=False, default="game_room")  # game_room | friend
    status = Column(String(20), nullable=False, default="pending")  # pending | accepted | declined | expired
    created_at = Column(DateTime(timezone=True), nullable=False, default=_utcnow)
