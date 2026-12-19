from __future__ import annotations

from sqlalchemy.orm import Session

from app.models import Accessory, ClothingCategory, ClothingItem

CATEGORIES = [
    ("tops", "Tops", "T-shirts, shirts, crop tops, blouses, sweaters, hoodies, and party tops.", 1),
    ("bottoms", "Bottoms", "Jeans, wide-leg pants, trousers, skirts, cargo pants, joggers, and leggings.", 2),
    ("dresses", "Dresses & One-Piece", "Mini, midi, maxi dresses, evening gowns, jumpsuits, rompers, and bodysuits.", 3),
    ("indian", "Indian Fashion", "Sarees, lehengas, salwar suits, anarkalis, kurtis, kurtas, shararas, and indo-western.", 4),
    ("outerwear", "Outerwear", "Denim jackets, leather jackets, blazers, trench coats, shrugs, and puffers.", 5),
    ("footwear", "Footwear", "Sneakers, heels, flats, sandals, boots, loafers, and traditional footwear.", 6),
]

CLOTHING_ITEMS = [
    # Tops
    ("classic-tee", "tops", "Essential Relaxed Tee", "t-shirt", "minimalist", "#f8fafc", "#e2e8f0", "cotton", "solid", "regular", "top", True),
    ("silk-blouse", "tops", "Pearl Draped Silk Blouse", "blouse", "quiet luxury", "#f5ebe0", "#d5bdaf", "silk", "solid", "relaxed", "top", True),
    ("cropped-rib-top", "tops", "Y2K Ribbed Crop Top", "crop top", "y2k", "#f472b6", "#fce7f3", "knit", "solid", "fitted", "top", True),
    ("oversized-hoodie", "tops", "Streetwear Cloud Hoodie", "hoodie", "streetwear", "#312e81", "#c084fc", "fleece", "ombre", "oversized", "top", True),
    ("oxford-shirt", "tops", "Crisp Oxford Shirt", "shirt", "old money", "#e0f2fe", "#93c5fd", "cotton", "stripes", "tailored", "top", False),
    ("velvet-party-top", "tops", "Midnight Velvet Corset Top", "party top", "partywear", "#4c1d95", "#f472b6", "velvet", "solid", "fitted", "top", True),
    ("cozy-cardigan", "tops", "Soft Knit Cardigan", "cardigan", "light academia", "#d6ccc2", "#8b5e34", "knit", "plaid", "relaxed", "top", False),
    ("graphic-sweatshirt", "tops", "Seoul Studio Sweatshirt", "sweatshirt", "korean-inspired", "#e2e8f0", "#4f46e5", "cotton", "geometric", "oversized", "top", True),
    ("halter-tank", "tops", "Minimal Halter Tank", "tank top", "casual", "#1e293b", "#94a3b8", "cotton", "solid", "fitted", "top", False),
    ("formal-satin-top", "tops", "Champagne Satin Wrap Top", "formal top", "elegant", "#fef3c7", "#d97706", "satin", "solid", "tailored", "top", False),

    # Bottoms
    ("wide-leg-jeans", "bottoms", "High-Waist Wide-Leg Jeans", "jeans", "streetwear", "#3b5998", "#1e3a5f", "denim", "solid", "wide", "bottom", True),
    ("pleated-trousers", "bottoms", "Tailored Pleated Trousers", "trousers", "old money", "#475569", "#1e293b", "linen", "solid", "tailored", "bottom", True),
    ("cargo-pants", "bottoms", "Utility Cargo Pants", "cargo pants", "streetwear", "#4d5d4e", "#2d3a2e", "cotton", "solid", "wide", "bottom", False),
    ("plaid-mini-skirt", "bottoms", "Preppy Plaid Mini Skirt", "mini skirt", "preppy", "#831843", "#fbcfe8", "cotton", "plaid", "flared", "bottom", True),
    ("satin-midi-skirt", "bottoms", "Bias-Cut Satin Midi Skirt", "midi skirt", "coquette", "#f9a8d4", "#fdf2f8", "satin", "solid", "flared", "bottom", True),
    ("boho-maxi-skirt", "bottoms", "Floral Tiered Maxi Skirt", "maxi skirt", "bohemian", "#0f766e", "#99f6e4", "chiffon", "floral", "flared", "bottom", False),
    ("tailored-shorts", "bottoms", "Linen Resort Shorts", "shorts", "casual", "#e7e5e4", "#a8a29e", "linen", "solid", "regular", "bottom", False),
    ("cloud-joggers", "bottoms", "Lounge Fleece Joggers", "joggers", "lounge wear", "#334155", "#64748b", "fleece", "solid", "relaxed", "bottom", False),
    ("studio-leggings", "bottoms", "Sculpt Studio Leggings", "leggings", "sporty", "#0f172a", "#475569", "satin", "solid", "fitted", "bottom", False),

    # Dresses & One-Piece
    ("velvet-evening-gown", "dresses", "Royal Velvet Evening Gown", "evening gown", "royal", "#3b0764", "#f59e0b", "velvet", "embroidered", "flared", "dress", True),
    ("silk-slip-midi", "dresses", "Champagne Slip Midi Dress", "midi dress", "quiet luxury", "#f5deb3", "#d4a373", "silk", "solid", "fitted", "dress", True),
    ("cottage-sundress", "dresses", "Meadow Floral Sundress", "casual dress", "cottagecore", "#fef9c3", "#f472b6", "cotton", "floral", "flared", "dress", True),
    ("sequin-party-mini", "dresses", "Starlight Party Mini Dress", "mini dress", "partywear", "#db2777", "#fde047", "metallic", "polka", "fitted", "dress", True),
    ("maxi-resort-dress", "dresses", "Sunset Ombre Maxi Dress", "maxi dress", "bohemian", "#fb7185", "#fbbf24", "chiffon", "ombre", "flared", "dress", False),
    ("tailored-jumpsuit", "dresses", "Monochrome Tailored Jumpsuit", "jumpsuit", "minimalist", "#18181b", "#e4e4e7", "linen", "solid", "tailored", "dress", True),
    ("denim-romper", "dresses", "Weekend Utility Romper", "romper", "casual", "#4b6b94", "#cbd5e1", "denim", "solid", "regular", "dress", False),
    ("sleek-bodysuit", "dresses", "Sculpted Knit Bodysuit", "bodysuit", "y2k", "#1f2937", "#ec4899", "knit", "solid", "fitted", "dress", False),

    # Indian Fashion
    ("kanchipuram-saree", "indian", "Royal Kanchipuram Silk Saree", "saree", "indian traditional", "#9d174d", "#f59e0b", "silk", "embroidered", "draped", "indian", True),
    ("organza-saree", "indian", "Pastel Floral Organza Saree", "saree", "elegant", "#fbcfe8", "#fef3c7", "chiffon", "floral", "draped", "indian", True),
    ("bridal-lehenga", "indian", "Zardozi Mirror Lehenga", "lehenga", "royal", "#7f1d1d", "#fbbf24", "velvet", "paisley", "flared", "indian", True),
    ("anarkali-gown", "indian", "Ivory Embroidered Anarkali", "anarkali", "indian traditional", "#fef3c7", "#d97706", "silk", "embroidered", "flared", "indian", True),
    ("pastel-sharara", "indian", "Mint Festive Sharara Set", "sharara set", "partywear", "#a7f3d0", "#f59e0b", "chiffon", "embroidered", "wide", "indian", True),
    ("chikankari-kurti", "indian", "Lucknowi Chikankari Kurti", "kurti", "minimalist", "#e0f2fe", "#f8fafc", "cotton", "embroidered", "regular", "indian", True),
    ("festive-kurta", "indian", "Regal Bandhgala Kurta Set", "kurta", "indian traditional", "#1e3a8a", "#fbbf24", "silk", "paisley", "tailored", "indian", True),
    ("indo-western-cape", "indian", "Indo-Western Cape Co-ord", "indo-western", "indo-western", "#4c1d95", "#f9a8d4", "satin", "geometric", "tailored", "indian", True),
    ("salwar-suit", "indian", "Classic Velvet Salwar Suit", "salwar suit", "indian traditional", "#065f46", "#fcd34d", "velvet", "embroidered", "relaxed", "indian", False),

    # Outerwear
    ("oversized-blazer", "outerwear", "Seoul Tailored Blazer", "blazer", "korean-inspired", "#27272a", "#a1a1aa", "cotton", "solid", "oversized", "outerwear", True),
    ("vintage-denim-jacket", "outerwear", "Washed Denim Jacket", "denim jacket", "vintage", "#4b6b94", "#dbeafe", "denim", "solid", "regular", "outerwear", True),
    ("moto-leather-jacket", "outerwear", "Obsidian Leather Jacket", "leather jacket", "grunge", "#18181b", "#71717a", "leather", "solid", "fitted", "outerwear", True),
    ("london-trench", "outerwear", "Camel Belted Trench Coat", "trench coat", "dark academia", "#b08968", "#7f5539", "cotton", "solid", "tailored", "outerwear", True),
    ("cloud-puffer", "outerwear", "Glacier Cropped Puffer", "puffer jacket", "sporty", "#bae6fd", "#f8fafc", "satin", "solid", "oversized", "outerwear", False),
    ("lace-shrug", "outerwear", "Soft Knit Cropped Shrug", "shrug", "coquette", "#fce7f3", "#f472b6", "knit", "solid", "fitted", "outerwear", False),

    # Footwear
    ("chunky-sneakers", "footwear", "Cloud Chunky Sneakers", "sneakers", "streetwear", "#f8fafc", "#6366f1", "leather", "solid", "regular", "footwear", True),
    ("strappy-heels", "footwear", "Metallic Strappy Heels", "heels", "partywear", "#e2e8f0", "#f59e0b", "metallic", "solid", "fitted", "footwear", True),
    ("combat-boots", "footwear", "Midnight Ankle Boots", "ankle boots", "goth", "#18181b", "#52525b", "leather", "solid", "regular", "footwear", True),
    ("knee-boots", "footwear", "Espresso Knee-High Boots", "knee-high boots", "dark academia", "#4a2c2a", "#8b5e34", "leather", "solid", "fitted", "footwear", False),
    ("penny-loafers", "footwear", "Heritage Leather Loafers", "loafers", "old money", "#3f2e21", "#d4a373", "leather", "solid", "regular", "footwear", True),
    ("embroidered-juttis", "footwear", "Golden Bridal Juttis", "traditional footwear", "indian traditional", "#f59e0b", "#9d174d", "silk", "embroidered", "regular", "footwear", True),
    ("minimal-flats", "footwear", "Bow Ballet Flats", "flats", "coquette", "#fce7f3", "#ec4899", "satin", "solid", "fitted", "footwear", False),
    ("breezy-sandals", "footwear", "Minimalist Strappy Sandals", "sandals", "casual", "#d6ccc2", "#8b5e34", "leather", "solid", "regular", "footwear", False),
]

ACCESSORIES = [
    ("wire-spectacles", "Wireframe Spectacles", "glasses", "eyes", "#d4af37", "metallic", "dark academia"),
    ("aviator-shades", "Retro Aviator Sunglasses", "sunglasses", "eyes", "#18181b", "metallic", "vintage"),
    ("cat-eye-shades", "Y2K Cat-Eye Shades", "sunglasses", "eyes", "#ec4899", "satin", "y2k"),
    ("pearl-necklace", "Layered Pearl Necklace", "necklace", "neck", "#f8fafc", "metallic", "quiet luxury"),
    ("choker-set", "Gold Kundan Choker", "necklace", "neck", "#f59e0b", "metallic", "indian traditional"),
    ("jhumka-earrings", "Heritage Gold Jhumkas", "earrings", "ears", "#fbbf24", "metallic", "indian traditional"),
    ("hoop-earrings", "Sculpted Gold Hoops", "earrings", "ears", "#eab308", "metallic", "minimalist"),
    ("bangles-stack", "Bridal Gold Bangles", "bangles", "wrist", "#f59e0b", "metallic", "royal"),
    ("smart-watch", "Minimal Luxury Watch", "watch", "wrist", "#cbd5e1", "metallic", "old money"),
    ("studio-headphones", "Aura Over-Ear Headphones", "headphones", "head", "#6366f1", "satin", "streetwear"),
    ("bucket-hat", "Seoul Corduroy Bucket Hat", "hat", "head", "#27272a", "velvet", "korean-inspired"),
    ("silk-hairband", "Pearl Satin Hairband", "hairband", "head", "#fbcfe8", "satin", "coquette"),
    ("baseball-cap", "Off-Duty Curved Cap", "cap", "head", "#1e3a8a", "cotton", "sporty"),
    ("structured-tote", "Parisian Tote Bag", "tote bag", "hand", "#7f5539", "leather", "old money"),
    ("mini-handbag", "Quilted Mini Handbag", "handbag", "hand", "#ec4899", "leather", "partywear"),
    ("city-backpack", "Minimal Campus Backpack", "backpack", "back", "#334155", "leather", "casual"),
    ("silk-scarf", "Botanical Silk Scarf", "scarf", "neck", "#0f766e", "silk", "bohemian"),
    ("chain-belt", "Gold Statement Belt", "belt", "waist", "#eab308", "metallic", "luxury"),
    ("silver-rings", "Stacked Signet Rings", "rings", "hand", "#e2e8f0", "metallic", "grunge"),
    ("velvet-scrunchie", "Velvet Bow Scrunchie", "scrunchie", "hair", "#9d174d", "velvet", "coquette"),
]


def seed_catalog(db: Session) -> None:
    """Idempotently seed clothing categories, items, and accessories."""
    cat_map = {}
    for slug, name, desc, order in CATEGORIES:
        existing = db.query(ClothingCategory).filter(ClothingCategory.slug == slug).first()
        if not existing:
            existing = ClothingCategory(slug=slug, name=name, description=desc, sort_order=order)
            db.add(existing)
            db.flush()
        cat_map[slug] = existing.id

    for (
        slug, cat_slug, name, sub_type, aesthetic, c1, c2, fabric, pattern, silhouette, slot, featured
    ) in CLOTHING_ITEMS:
        existing = db.query(ClothingItem).filter(ClothingItem.slug == slug).first()
        if not existing:
            db.add(
                ClothingItem(
                    slug=slug,
                    category_id=cat_map[cat_slug],
                    name=name,
                    sub_type=sub_type,
                    aesthetic=aesthetic,
                    default_color=c1,
                    secondary_color=c2,
                    fabric=fabric,
                    pattern=pattern,
                    silhouette=silhouette,
                    layer_slot=slot,
                    tags=[cat_slug, sub_type, aesthetic, fabric, pattern],
                    is_featured=featured,
                )
            )

    for slug, name, acc_type, slot, color, material, aesthetic in ACCESSORIES:
        existing = db.query(Accessory).filter(Accessory.slug == slug).first()
        if not existing:
            db.add(
                Accessory(
                    slug=slug,
                    name=name,
                    accessory_type=acc_type,
                    slot=slot,
                    default_color=color,
                    material=material,
                    aesthetic=aesthetic,
                )
            )

    db.commit()
