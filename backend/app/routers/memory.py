from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import ApprovedMemory, User, UserPreference
from app.schemas import MemoryCreateRequest, MemoryUpdateRequest
from app.security import get_current_user, moderate_user_text

router = APIRouter(prefix="/api/memory", tags=["Consent-Based Memory"])


@router.get("")
def list_memories(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    prefs = db.query(UserPreference).filter(UserPreference.user_id == user.id).first()
    rows = (
        db.query(ApprovedMemory)
        .filter(ApprovedMemory.user_id == user.id)
        .order_by(ApprovedMemory.updated_at.desc())
        .all()
    )
    return {
        "memory_consent_enabled": prefs.memory_consent_enabled if prefs else False,
        "memories": [
            {
                "id": r.id,
                "category": r.category,
                "key": r.key,
                "value": r.value,
                "source": r.source,
                "consent_granted": r.consent_granted,
                "is_enabled": r.is_enabled,
                "updated_at": r.updated_at.isoformat() if r.updated_at else None,
            }
            for r in rows
        ],
    }


@router.post("", status_code=201)
def create_memory(
    payload: MemoryCreateRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not payload.consent_granted:
        raise HTTPException(
            status_code=400,
            detail="Explicit user consent is required before saving personal memories.",
        )
    row = ApprovedMemory(
        user_id=user.id,
        category=payload.category,
        key=moderate_user_text(payload.key, "memory label"),
        value=moderate_user_text(payload.value, "memory value"),
        source=payload.source,
        consent_granted=True,
        is_enabled=True,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return {"id": row.id, "key": row.key, "value": row.value, "created": True}


@router.put("/{memory_id}")
def update_memory(
    memory_id: str,
    payload: MemoryUpdateRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    row = db.query(ApprovedMemory).filter(ApprovedMemory.id == memory_id, ApprovedMemory.user_id == user.id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Memory not found.")
    if payload.key is not None:
        row.key = moderate_user_text(payload.key, "memory label")
    if payload.value is not None:
        row.value = moderate_user_text(payload.value, "memory value")
    if payload.category is not None:
        row.category = payload.category
    if payload.is_enabled is not None:
        row.is_enabled = payload.is_enabled
    db.commit()
    return {"id": row.id, "is_enabled": row.is_enabled, "updated": True}


@router.delete("/{memory_id}")
def delete_memory(memory_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    row = db.query(ApprovedMemory).filter(ApprovedMemory.id == memory_id, ApprovedMemory.user_id == user.id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Memory not found.")
    db.delete(row)
    db.commit()
    return {"deleted": True}


@router.delete("")
def clear_all_memories(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    db.query(ApprovedMemory).filter(ApprovedMemory.user_id == user.id).delete()
    db.commit()
    return {"cleared": True}
