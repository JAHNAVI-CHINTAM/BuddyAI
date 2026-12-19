from __future__ import annotations

import uuid
from pathlib import Path
from typing import Optional

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.models import (
    Accessory,
    ClothingCategory,
    ClothingItem,
    CustomOutfitDesign,
    SavedWardrobe,
    User,
)
from app.schemas import CustomOutfitCreateRequest, SavedWardrobeCreateRequest
from app.security import get_current_user, moderate_user_text

router = APIRouter(prefix="/api/wardrobe", tags=["Fashion & Custom Designer"])

_ALLOWED_IMAGE_TYPES = {"image/png", "image/jpeg", "image/webp"}


@router.get("/categories")
def list_categories(db: Session = Depends(get_db)):
    cats = db.query(ClothingCategory).order_by(ClothingCategory.sort_order.asc()).all()
    return [
        {"id": c.id, "slug": c.slug, "name": c.name, "description": c.description, "sort_order": c.sort_order}
        for c in cats
    ]


@router.get("/items")
def list_clothing_items(
    category: Optional[str] = Query(None),
    aesthetic: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    db: Session = Depends(get_db),
):
    query = db.query(ClothingItem).join(ClothingCategory)
    if category and category != "all":
        query = query.filter(ClothingCategory.slug == category)
    if aesthetic and aesthetic != "all":
        query = query.filter(ClothingItem.aesthetic == aesthetic.lower())
    if search:
        term = f"%{search.lower()}%"
        query = query.filter(ClothingItem.name.ilike(term) | ClothingItem.sub_type.ilike(term))
    items = query.all()
    return [
        {
            "id": i.id,
            "slug": i.slug,
            "category": i.category.slug,
            "name": i.name,
            "sub_type": i.sub_type,
            "aesthetic": i.aesthetic,
            "default_color": i.default_color,
            "secondary_color": i.secondary_color,
            "fabric": i.fabric,
            "pattern": i.pattern,
            "silhouette": i.silhouette,
            "layer_slot": i.layer_slot,
            "tags": i.tags,
            "is_featured": i.is_featured,
        }
        for i in items
    ]


@router.get("/accessories")
def list_accessories(aesthetic: Optional[str] = Query(None), db: Session = Depends(get_db)):
    query = db.query(Accessory)
    if aesthetic and aesthetic != "all":
        query = query.filter(Accessory.aesthetic == aesthetic.lower())
    return [
        {
            "id": a.id,
            "slug": a.slug,
            "name": a.name,
            "accessory_type": a.accessory_type,
            "slot": a.slot,
            "default_color": a.default_color,
            "material": a.material,
            "aesthetic": a.aesthetic,
        }
        for a in query.all()
    ]


@router.get("/designs")
def list_custom_designs(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    designs = (
        db.query(CustomOutfitDesign)
        .filter(CustomOutfitDesign.user_id == user.id)
        .order_by(CustomOutfitDesign.created_at.desc())
        .all()
    )
    return [
        {
            "id": d.id,
            "name": d.name,
            "base_item_slug": d.base_item_slug,
            "layer_slot": d.layer_slot,
            "primary_color": d.primary_color,
            "secondary_color": d.secondary_color,
            "accent_color": d.accent_color,
            "pattern": d.pattern,
            "fabric": d.fabric,
            "sleeve_style": d.sleeve_style,
            "neckline": d.neckline,
            "garment_length": d.garment_length,
            "embellishments": d.embellishments,
            "embroidery_style": d.embroidery_style,
            "inspiration_image_url": d.inspiration_image_url,
            "design_payload": d.design_payload,
            "created_at": d.created_at.isoformat() if d.created_at else None,
        }
        for d in designs
    ]


@router.post("/designs", status_code=201)
def create_custom_design(
    payload: CustomOutfitCreateRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    design = CustomOutfitDesign(
        user_id=user.id,
        name=moderate_user_text(payload.name, "design name"),
        base_item_slug=payload.base_item_slug,
        layer_slot=payload.layer_slot,
        primary_color=payload.primary_color,
        secondary_color=payload.secondary_color,
        accent_color=payload.accent_color,
        pattern=payload.pattern,
        fabric=payload.fabric,
        sleeve_style=payload.sleeve_style,
        neckline=payload.neckline,
        garment_length=payload.garment_length,
        embellishments=payload.embellishments,
        embroidery_style=payload.embroidery_style,
        inspiration_image_url=payload.inspiration_image_url,
        design_payload=payload.design_payload,
    )
    db.add(design)
    db.commit()
    db.refresh(design)
    return {"id": design.id, "name": design.name, "created": True}


@router.delete("/designs/{design_id}")
def delete_custom_design(design_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    design = db.query(CustomOutfitDesign).filter(CustomOutfitDesign.id == design_id, CustomOutfitDesign.user_id == user.id).first()
    if not design:
        raise HTTPException(status_code=404, detail="Design not found.")
    db.delete(design)
    db.commit()
    return {"deleted": True}


@router.post("/inspiration-upload")
async def upload_inspiration_image(
    file: UploadFile = File(...),
    user: User = Depends(get_current_user),
):
    if file.content_type not in _ALLOWED_IMAGE_TYPES:
        raise HTTPException(status_code=400, detail="Only PNG, JPEG, or WebP inspiration images are allowed.")
    content = await file.read()
    max_bytes = settings.max_upload_mb * 1024 * 1024
    if len(content) > max_bytes:
        raise HTTPException(status_code=400, detail=f"Image exceeds {settings.max_upload_mb} MB limit.")

    ext = {"image/png": ".png", "image/jpeg": ".jpg", "image/webp": ".webp"}[file.content_type]
    folder = settings.upload_dir / "inspiration" / user.id
    folder.mkdir(parents=True, exist_ok=True)
    filename = f"{uuid.uuid4().hex}{ext}"
    (folder / filename).write_bytes(content)
    return {"url": f"/uploads/inspiration/{user.id}/{filename}", "filename": filename}


@router.get("/saved-outfits")
def list_saved_outfits(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = db.query(SavedWardrobe).filter(SavedWardrobe.user_id == user.id).order_by(SavedWardrobe.created_at.desc()).all()
    return [
        {
            "id": r.id,
            "character_role": r.character_role,
            "outfit_name": r.outfit_name,
            "aesthetic": r.aesthetic,
            "outfit_snapshot": r.outfit_snapshot,
            "is_favourite": r.is_favourite,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]


@router.post("/saved-outfits", status_code=201)
def save_outfit(
    payload: SavedWardrobeCreateRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    row = SavedWardrobe(
        user_id=user.id,
        outfit_name=moderate_user_text(payload.outfit_name, "outfit name"),
        character_role=payload.character_role,
        aesthetic=payload.aesthetic,
        outfit_snapshot=payload.outfit_snapshot,
        is_favourite=payload.is_favourite,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return {"id": row.id, "outfit_name": row.outfit_name, "created": True}


@router.delete("/saved-outfits/{outfit_id}")
def delete_saved_outfit(outfit_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    row = db.query(SavedWardrobe).filter(SavedWardrobe.id == outfit_id, SavedWardrobe.user_id == user.id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Saved outfit not found.")
    db.delete(row)
    db.commit()
    return {"deleted": True}
