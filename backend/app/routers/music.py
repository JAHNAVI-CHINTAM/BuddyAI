from __future__ import annotations

from typing import Optional
from urllib.parse import quote_plus

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.models import (
    FavouriteArtist,
    FavouriteSong,
    MusicFeedback,
    MusicPlaylist,
    MusicPreference,
    User,
)
from app.schemas import (
    FavouriteArtistRequest,
    FavouriteSongRequest,
    MusicFeedbackRequest,
    MusicPreferencesUpdateRequest,
    PlaylistCreateRequest,
)
from app.security import get_current_user, moderate_user_text

router = APIRouter(prefix="/api/music", tags=["Mood-Based Music Companion"])

MOODS = [
    "happy", "sad", "heartbroken", "romantic", "relaxed", "stressed", "angry",
    "motivated", "lonely", "nostalgic", "energetic", "sleepy", "confident", "peaceful",
]

# Curated recommendation catalog (external links point to authorized search pages — NO unauthorized audio downloads)
# Tracks flagged `playable_in_app: True` use BuddyAI's original royalty-free Web Audio API mood soundscapes!
CURATED_TRACKS = [
    # Original in-app synthesized ambient soundscapes
    {"id": "synth-velvet-dawn", "title": "Velvet Dawn (BuddyAI Soundscape)", "artist": "BuddyAI Studio", "mood": "peaceful", "genre": "Instrumental", "language": "Instrumental", "bpm": 68, "keyFreq": 220, "chord": [220, 277.18, 329.63, 415.3], "gradient": ["#0f766e", "#6366f1"], "playable_in_app": True, "provider": "buddyai_synth"},
    {"id": "synth-rainy-lofi", "title": "Midnight Window Lo-fi (Live Synth)", "artist": "BuddyAI Studio", "mood": "relaxed", "genre": "Lo-fi", "language": "Instrumental", "bpm": 76, "keyFreq": 196, "chord": [196, 246.94, 293.66, 369.99], "gradient": ["#312e81", "#ec4899"], "playable_in_app": True, "provider": "buddyai_synth"},
    {"id": "synth-golden-hour", "title": "Golden Hour Glow (Live Synth)", "artist": "BuddyAI Studio", "mood": "happy", "genre": "Acoustic", "language": "Instrumental", "bpm": 108, "keyFreq": 261.63, "chord": [261.63, 329.63, 392.0, 493.88], "gradient": ["#f59e0b", "#ec4899"], "playable_in_app": True, "provider": "buddyai_synth"},
    {"id": "synth-study-drift", "title": "Deep Focus Nebula (Live Synth)", "artist": "BuddyAI Studio", "mood": "motivated", "genre": "EDM", "language": "Instrumental", "bpm": 96, "keyFreq": 246.94, "chord": [246.94, 311.13, 369.99, 440], "gradient": ["#1d4ed8", "#06b6d4"], "playable_in_app": True, "provider": "buddyai_synth"},
    {"id": "synth-sleep-clouds", "title": "Soft Cloud Drift (Sleep Ambient)", "artist": "BuddyAI Studio", "mood": "sleepy", "genre": "Classical", "language": "Instrumental", "bpm": 54, "keyFreq": 174.61, "chord": [174.61, 220, 261.63, 329.63], "gradient": ["#1e1b4b", "#4c1d95"], "playable_in_app": True, "provider": "buddyai_synth"},
    {"id": "synth-nostalgia-tape", "title": "Polaroid Echoes (Live Synth)", "artist": "BuddyAI Studio", "mood": "nostalgic", "genre": "Indie", "language": "Instrumental", "bpm": 82, "keyFreq": 233.08, "chord": [233.08, 293.66, 349.23, 440], "gradient": ["#9d174d", "#f59e0b"], "playable_in_app": True, "provider": "buddyai_synth"},

    # External authorized discovery recommendations (clearly tagged playable_in_app: False)
    {"id": "rec-telugu-peace-1", "title": "Inkem Inkem Inkem Kaavaale", "artist": "Sid Sriram", "mood": "romantic", "genre": "Regional music", "language": "Telugu", "gradient": ["#ec4899", "#8b5cf6"], "playable_in_app": False, "provider": "recommendation"},
    {"id": "rec-telugu-peace-2", "title": "Samajavaragamana", "artist": "Sid Sriram", "mood": "peaceful", "genre": "Regional music", "language": "Telugu", "gradient": ["#0ea5e9", "#6366f1"], "playable_in_app": False, "provider": "recommendation"},
    {"id": "rec-telugu-nost-1", "title": "Ooru Palletooru", "artist": "Ram Miriyala", "mood": "nostalgic", "genre": "Regional music", "language": "Telugu", "gradient": ["#d97706", "#b45309"], "playable_in_app": False, "provider": "recommendation"},
    {"id": "rec-hindi-sad-1", "title": "Tum Hi Ho", "artist": "Arijit Singh", "mood": "heartbroken", "genre": "Romantic", "language": "Hindi", "gradient": ["#4c1d95", "#be123c"], "playable_in_app": False, "provider": "recommendation"},
    {"id": "rec-hindi-happy-1", "title": "Ilahi", "artist": "Arijit Singh", "mood": "happy", "genre": "Indie", "language": "Hindi", "gradient": ["#f59e0b", "#10b981"], "playable_in_app": False, "provider": "recommendation"},
    {"id": "rec-hindi-calm-1", "title": "Iktara", "artist": "Kavita Seth & Amit Trivedi", "mood": "peaceful", "genre": "Acoustic", "language": "Hindi", "gradient": ["#0f766e", "#f59e0b"], "playable_in_app": False, "provider": "recommendation"},
    {"id": "rec-tamil-rom-1", "title": "Vaseegara", "artist": "Bombay Jayashri", "mood": "romantic", "genre": "Classical", "language": "Tamil", "gradient": ["#7c3aed", "#ec4899"], "playable_in_app": False, "provider": "recommendation"},
    {"id": "rec-en-conf-1", "title": "Levitating", "artist": "Dua Lipa", "mood": "confident", "genre": "Pop", "language": "English", "gradient": ["#db2777", "#6366f1"], "playable_in_app": False, "provider": "recommendation"},
    {"id": "rec-en-energy-1", "title": "Blinding Lights", "artist": "The Weeknd", "mood": "energetic", "genre": "Pop", "language": "English", "gradient": ["#dc2626", "#f59e0b"], "playable_in_app": False, "provider": "recommendation"},
    {"id": "rec-en-sad-1", "title": "Fix You", "artist": "Coldplay", "mood": "sad", "genre": "Rock", "language": "English", "gradient": ["#1e3a8a", "#475569"], "playable_in_app": False, "provider": "recommendation"},
    {"id": "rec-en-lonely-1", "title": "Night Changes", "artist": "One Direction", "mood": "lonely", "genre": "Indie", "language": "English", "gradient": ["#312e81", "#1e293b"], "playable_in_app": False, "provider": "recommendation"},
    {"id": "rec-en-stressed-1", "title": "Weightless", "artist": "Marconi Union", "mood": "stressed", "genre": "Instrumental", "language": "English", "gradient": ["#0891b2", "#1e1b4b"], "playable_in_app": False, "provider": "recommendation"},
    {"id": "rec-en-angry-1", "title": "Believer", "artist": "Imagine Dragons", "mood": "angry", "genre": "Rock", "language": "English", "gradient": ["#991b1b", "#18181b"], "playable_in_app": False, "provider": "recommendation"},
    {"id": "rec-en-mot-1", "title": "Unstoppable", "artist": "Sia", "mood": "motivated", "genre": "Pop", "language": "English", "gradient": ["#f97316", "#ec4899"], "playable_in_app": False, "provider": "recommendation"},
    {"id": "rec-ko-happy-1", "title": "Dynamite", "artist": "BTS", "mood": "happy", "genre": "Pop", "language": "Korean", "gradient": ["#f472b6", "#fbbf24"], "playable_in_app": False, "provider": "recommendation"},
    {"id": "rec-en-jazz-1", "title": "Fly Me to the Moon", "artist": "Frank Sinatra", "mood": "relaxed", "genre": "Jazz", "language": "English", "gradient": ["#334155", "#d97706"], "playable_in_app": False, "provider": "recommendation"},
    {"id": "rec-en-rnb-1", "title": "Best Part", "artist": "Daniel Caesar & H.E.R.", "mood": "romantic", "genre": "R&B", "language": "English", "gradient": ["#be185d", "#6d28d9"], "playable_in_app": False, "provider": "recommendation"},
    {"id": "rec-en-hh-1", "title": "Sunflower", "artist": "Post Malone & Swae Lee", "mood": "confident", "genre": "Hip-hop", "language": "English", "gradient": ["#eab308", "#ea580c"], "playable_in_app": False, "provider": "recommendation"},
]


def _decorate_track(track: dict) -> dict:
    q = quote_plus(f"{track['title']} {track['artist']}")
    return {
        **track,
        "spotify_search_url": f"https://open.spotify.com/search/{q}",
        "youtube_music_url": f"https://music.youtube.com/search?q={q}",
    }


@router.get("/discover")
def discover_music(
    mood: Optional[str] = Query(None),
    language: Optional[str] = Query(None),
    genre: Optional[str] = Query(None),
):
    results = []
    for t in CURATED_TRACKS:
        if mood and mood != "all" and t["mood"] != mood.lower():
            continue
        if language and language != "all" and t["language"].lower() != language.lower():
            continue
        if genre and genre != "all" and t["genre"].lower() != genre.lower():
            continue
        results.append(_decorate_track(t))
    # Always include at least one matching in-app synth track note if empty
    return {
        "moods": MOODS,
        "integrations": {
            "spotify_configured": bool(settings.spotify_client_id and settings.spotify_client_secret),
            "youtube_configured": bool(settings.youtube_api_key),
            "in_app_synth_available": True,
        },
        "tracks": results,
    }


@router.get("/preferences")
def get_music_preferences(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    pref = db.query(MusicPreference).filter(MusicPreference.user_id == user.id).first()
    fav_songs = db.query(FavouriteSong).filter(FavouriteSong.user_id == user.id).all()
    fav_artists = db.query(FavouriteArtist).filter(FavouriteArtist.user_id == user.id).all()
    playlists = db.query(MusicPlaylist).filter(MusicPlaylist.user_id == user.id).order_by(MusicPlaylist.created_at.desc()).all()
    return {
        "preferred_genres": pref.preferred_genres if pref else [],
        "preferred_languages": pref.preferred_languages if pref else [],
        "preferred_styles": pref.preferred_styles if pref else [],
        "companion_suggestions_enabled": pref.companion_suggestions_enabled if pref else True,
        "favourite_songs": [
            {
                "id": s.id, "track_id": s.track_id, "title": s.title, "artist": s.artist,
                "mood": s.mood, "genre": s.genre, "language": s.language,
                "playable_in_app": s.playable_in_app, "external_url": s.external_url,
            }
            for s in fav_songs
        ],
        "favourite_artists": [{"id": a.id, "artist_name": a.artist_name, "genre": a.genre, "language": a.language} for a in fav_artists],
        "playlists": [{"id": p.id, "name": p.name, "mood": p.mood, "description": p.description, "tracks": p.tracks} for p in playlists],
    }


@router.put("/preferences")
def update_music_preferences(payload: MusicPreferencesUpdateRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    pref = db.query(MusicPreference).filter(MusicPreference.user_id == user.id).first()
    if not pref:
        pref = MusicPreference(user_id=user.id)
        db.add(pref)
    for field in ("preferred_genres", "preferred_languages", "preferred_styles", "companion_suggestions_enabled"):
        val = getattr(payload, field)
        if val is not None:
            setattr(pref, field, val)
    db.commit()
    return {"updated": True}


@router.post("/favourites/songs", status_code=201)
def add_favourite_song(payload: FavouriteSongRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    existing = db.query(FavouriteSong).filter(FavouriteSong.user_id == user.id, FavouriteSong.track_id == payload.track_id).first()
    if existing:
        return {"id": existing.id, "already_saved": True}
    row = FavouriteSong(user_id=user.id, **payload.model_dump())
    db.add(row)
    db.commit()
    db.refresh(row)
    return {"id": row.id, "saved": True}


@router.delete("/favourites/songs/{track_id}")
def remove_favourite_song(track_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    db.query(FavouriteSong).filter(FavouriteSong.user_id == user.id, FavouriteSong.track_id == track_id).delete()
    db.commit()
    return {"deleted": True}


@router.post("/favourites/artists", status_code=201)
def add_favourite_artist(payload: FavouriteArtistRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    name = moderate_user_text(payload.artist_name, "artist name")
    existing = db.query(FavouriteArtist).filter(FavouriteArtist.user_id == user.id, FavouriteArtist.artist_name == name).first()
    if existing:
        return {"id": existing.id, "already_saved": True}
    row = FavouriteArtist(user_id=user.id, artist_name=name, genre=payload.genre, language=payload.language)
    db.add(row)
    db.commit()
    db.refresh(row)
    return {"id": row.id, "saved": True}


@router.post("/playlists", status_code=201)
def create_playlist(payload: PlaylistCreateRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    row = MusicPlaylist(
        user_id=user.id,
        name=moderate_user_text(payload.name, "playlist name"),
        mood=payload.mood,
        description=payload.description,
        tracks=payload.tracks,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return {"id": row.id, "name": row.name, "created": True}


@router.delete("/playlists/{playlist_id}")
def delete_playlist(playlist_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    row = db.query(MusicPlaylist).filter(MusicPlaylist.id == playlist_id, MusicPlaylist.user_id == user.id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Playlist not found.")
    db.delete(row)
    db.commit()
    return {"deleted": True}


@router.post("/feedback", status_code=201)
def record_feedback(payload: MusicFeedbackRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    db.add(MusicFeedback(user_id=user.id, track_id=payload.track_id, mood=payload.mood, rating=payload.rating))
    db.commit()
    return {"recorded": True}
