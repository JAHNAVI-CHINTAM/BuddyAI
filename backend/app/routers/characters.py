from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import CharacterAppearance, CharacterProfile, User
from app.schemas import CharacterUpsertRequest
from app.security import get_current_user, moderate_user_text

router = APIRouter(prefix="/api/characters", tags=["3D Characters"])


def _serialize_char(char: CharacterProfile) -> dict:
    app = char.appearance
    return {
        "id": char.id,
        "role": char.role,
        "name": char.name,
        "is_active": char.is_active,
        "pose": char.pose,
        "expression": char.expression,
        "external_glb_url": char.external_glb_url,
        "face_params": app.face_params if app else {},
        "body_params": app.body_params if app else {},
        "hair_params": app.hair_params if app else {},
        "makeup_params": app.makeup_params if app else {},
        "outfit_params": app.outfit_params if app else {},
        "updated_at": char.updated_at.isoformat() if char.updated_at else None,
    }


@router.get("")
def list_characters(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    chars = db.query(CharacterProfile).filter(CharacterProfile.user_id == user.id).all()
    return [_serialize_char(c) for c in chars]


@router.get("/{role}")
def get_character_by_role(role: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if role not in ("avatar", "buddy"):
        raise HTTPException(status_code=400, detail="Role must be 'avatar' or 'buddy'.")
    char = db.query(CharacterProfile).filter(CharacterProfile.user_id == user.id, CharacterProfile.role == role, CharacterProfile.is_active.is_(True)).first()
    if not char:
        raise HTTPException(status_code=404, detail="Character not found.")
    return _serialize_char(char)


@router.put("/{role}")
def update_character(role: str, payload: CharacterUpsertRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if role not in ("avatar", "buddy"):
        raise HTTPException(status_code=400, detail="Role must be 'avatar' or 'buddy'.")
    char = db.query(CharacterProfile).filter(CharacterProfile.user_id == user.id, CharacterProfile.role == role, CharacterProfile.is_active.is_(True)).first()
    if not char:
        char = CharacterProfile(user_id=user.id, role=role, name=payload.name or role.title(), is_active=True)
        db.add(char)
        db.flush()
    if payload.name:
        char.name = moderate_user_text(payload.name, "character name")
    if payload.pose:
        char.pose = payload.pose
    if payload.expression:
        char.expression = payload.expression
    if payload.external_glb_url is not None:
        char.external_glb_url = payload.external_glb_url[:512] if payload.external_glb_url else None

    app = db.query(CharacterAppearance).filter(CharacterAppearance.character_id == char.id).first()
    if not app:
        app = CharacterAppearance(character_id=char.id)
        db.add(app)
    for field in ("face_params", "body_params", "hair_params", "makeup_params", "outfit_params"):
        val = getattr(payload, field)
        if val is not None:
            merged = dict(getattr(app, field) or {})
            merged.update(val)
            setattr(app, field, merged)

    db.commit()
    db.refresh(char)
    return _serialize_char(char)


@router.post("/presets")
def save_character_preset(payload: CharacterUpsertRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Save an additional character appearance preset (users can save multiple appearances)."""
    name = moderate_user_text(payload.name or "Saved Look", "preset name")
    char = CharacterProfile(
        user_id=user.id,
        role=payload.role,
        name=name,
        is_active=False,
        pose=payload.pose or "relaxed",
        expression=payload.expression or "smile",
    )
    db.add(char)
    db.flush()
    db.add(
        CharacterAppearance(
            character_id=char.id,
            face_params=payload.face_params or {},
            body_params=payload.body_params or {},
            hair_params=payload.hair_params or {},
            makeup_params=payload.makeup_params or {},
            outfit_params=payload.outfit_params or {},
        )
    )
    db.commit()
    db.refresh(char)
    return _serialize_char(char)


@router.delete("/presets/{character_id}")
def delete_character_preset(character_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    char = db.query(CharacterProfile).filter(CharacterProfile.id == character_id, CharacterProfile.user_id == user.id).first()
    if not char:
        raise HTTPException(status_code=404, detail="Character preset not found.")
    if char.is_active:
        raise HTTPException(status_code=400, detail="Cannot delete your active primary character.")
    db.delete(char)
    db.commit()
    return {"deleted": True}
