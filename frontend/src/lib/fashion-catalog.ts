import type { AccessoryDTO, ClothingItemDTO } from "./types";

export const FASHION_CATEGORIES = [
  { slug: "all", name: "All Styles" },
  { slug: "tops", name: "Tops" },
  { slug: "bottoms", name: "Bottoms" },
  { slug: "dresses", name: "Dresses & One-Piece" },
  { slug: "indian", name: "Indian Fashion" },
  { slug: "outerwear", name: "Outerwear" },
  { slug: "footwear", name: "Footwear" },
];

export const FASHION_AESTHETICS = [
  "all", "minimalist", "casual", "streetwear", "old money", "quiet luxury",
  "royal", "elegant", "vintage", "y2k", "coquette", "cottagecore",
  "dark academia", "light academia", "bohemian", "grunge", "goth", "preppy",
  "sporty", "korean-inspired", "western", "luxury", "partywear",
  "lounge wear", "indian traditional", "indo-western",
];

export const LOCAL_CLOTHING_CATALOG: ClothingItemDTO[] = [
  // Tops
  { slug: "classic-tee", category: "tops", name: "Essential Relaxed Tee", sub_type: "t-shirt", aesthetic: "minimalist", default_color: "#f8fafc", secondary_color: "#e2e8f0", fabric: "cotton", pattern: "solid", silhouette: "regular", layer_slot: "top", is_featured: true },
  { slug: "silk-blouse", category: "tops", name: "Pearl Draped Silk Blouse", sub_type: "blouse", aesthetic: "quiet luxury", default_color: "#f5ebe0", secondary_color: "#d5bdaf", fabric: "silk", pattern: "solid", silhouette: "relaxed", layer_slot: "top", is_featured: true },
  { slug: "cropped-rib-top", category: "tops", name: "Y2K Ribbed Crop Top", sub_type: "crop top", aesthetic: "y2k", default_color: "#f472b6", secondary_color: "#fce7f3", fabric: "knit", pattern: "solid", silhouette: "fitted", layer_slot: "top", is_featured: true },
  { slug: "oversized-hoodie", category: "tops", name: "Streetwear Cloud Hoodie", sub_type: "hoodie", aesthetic: "streetwear", default_color: "#312e81", secondary_color: "#c084fc", fabric: "fleece", pattern: "ombre", silhouette: "oversized", layer_slot: "top", is_featured: true },
  { slug: "oxford-shirt", category: "tops", name: "Crisp Oxford Shirt", sub_type: "shirt", aesthetic: "old money", default_color: "#e0f2fe", secondary_color: "#93c5fd", fabric: "cotton", pattern: "stripes", silhouette: "tailored", layer_slot: "top" },
  { slug: "velvet-party-top", category: "tops", name: "Midnight Velvet Corset Top", sub_type: "party top", aesthetic: "partywear", default_color: "#4c1d95", secondary_color: "#f472b6", fabric: "velvet", pattern: "solid", silhouette: "fitted", layer_slot: "top", is_featured: true },
  { slug: "cozy-cardigan", category: "tops", name: "Soft Knit Cardigan", sub_type: "cardigan", aesthetic: "light academia", default_color: "#d6ccc2", secondary_color: "#8b5e34", fabric: "knit", pattern: "plaid", silhouette: "relaxed", layer_slot: "top" },
  { slug: "graphic-sweatshirt", category: "tops", name: "Seoul Studio Sweatshirt", sub_type: "sweatshirt", aesthetic: "korean-inspired", default_color: "#e2e8f0", secondary_color: "#4f46e5", fabric: "cotton", pattern: "geometric", silhouette: "oversized", layer_slot: "top", is_featured: true },
  { slug: "halter-tank", category: "tops", name: "Minimal Halter Tank", sub_type: "tank top", aesthetic: "casual", default_color: "#1e293b", secondary_color: "#94a3b8", fabric: "cotton", pattern: "solid", silhouette: "fitted", layer_slot: "top" },
  { slug: "formal-satin-top", category: "tops", name: "Champagne Satin Wrap Top", sub_type: "formal top", aesthetic: "elegant", default_color: "#fef3c7", secondary_color: "#d97706", fabric: "satin", pattern: "solid", silhouette: "tailored", layer_slot: "top" },
  // Bottoms
  { slug: "wide-leg-jeans", category: "bottoms", name: "High-Waist Wide-Leg Jeans", sub_type: "jeans", aesthetic: "streetwear", default_color: "#3b5998", secondary_color: "#1e3a5f", fabric: "denim", pattern: "solid", silhouette: "wide", layer_slot: "bottom", is_featured: true },
  { slug: "pleated-trousers", category: "bottoms", name: "Tailored Pleated Trousers", sub_type: "trousers", aesthetic: "old money", default_color: "#475569", secondary_color: "#1e293b", fabric: "linen", pattern: "solid", silhouette: "tailored", layer_slot: "bottom", is_featured: true },
  { slug: "cargo-pants", category: "bottoms", name: "Utility Cargo Pants", sub_type: "cargo pants", aesthetic: "streetwear", default_color: "#4d5d4e", secondary_color: "#2d3a2e", fabric: "cotton", pattern: "solid", silhouette: "wide", layer_slot: "bottom" },
  { slug: "plaid-mini-skirt", category: "bottoms", name: "Preppy Plaid Mini Skirt", sub_type: "mini skirt", aesthetic: "preppy", default_color: "#831843", secondary_color: "#fbcfe8", fabric: "cotton", pattern: "plaid", silhouette: "flared", layer_slot: "bottom", is_featured: true },
  { slug: "satin-midi-skirt", category: "bottoms", name: "Bias-Cut Satin Midi Skirt", sub_type: "midi skirt", aesthetic: "coquette", default_color: "#f9a8d4", secondary_color: "#fdf2f8", fabric: "satin", pattern: "solid", silhouette: "flared", layer_slot: "bottom", is_featured: true },
  { slug: "boho-maxi-skirt", category: "bottoms", name: "Floral Tiered Maxi Skirt", sub_type: "maxi skirt", aesthetic: "bohemian", default_color: "#0f766e", secondary_color: "#99f6e4", fabric: "chiffon", pattern: "floral", silhouette: "flared", layer_slot: "bottom" },
  { slug: "tailored-shorts", category: "bottoms", name: "Linen Resort Shorts", sub_type: "shorts", aesthetic: "casual", default_color: "#e7e5e4", secondary_color: "#a8a29e", fabric: "linen", pattern: "solid", silhouette: "regular", layer_slot: "bottom" },
  { slug: "cloud-joggers", category: "bottoms", name: "Lounge Fleece Joggers", sub_type: "joggers", aesthetic: "lounge wear", default_color: "#334155", secondary_color: "#64748b", fabric: "fleece", pattern: "solid", silhouette: "relaxed", layer_slot: "bottom" },
  // Dresses
  { slug: "velvet-evening-gown", category: "dresses", name: "Royal Velvet Evening Gown", sub_type: "evening gown", aesthetic: "royal", default_color: "#3b0764", secondary_color: "#f59e0b", fabric: "velvet", pattern: "embroidered", silhouette: "flared", layer_slot: "dress", is_featured: true },
  { slug: "silk-slip-midi", category: "dresses", name: "Champagne Slip Midi Dress", sub_type: "midi dress", aesthetic: "quiet luxury", default_color: "#f5deb3", secondary_color: "#d4a373", fabric: "silk", pattern: "solid", silhouette: "fitted", layer_slot: "dress", is_featured: true },
  { slug: "cottage-sundress", category: "dresses", name: "Meadow Floral Sundress", sub_type: "casual dress", aesthetic: "cottagecore", default_color: "#fef9c3", secondary_color: "#f472b6", fabric: "cotton", pattern: "floral", silhouette: "flared", layer_slot: "dress", is_featured: true },
  { slug: "sequin-party-mini", category: "dresses", name: "Starlight Party Mini Dress", sub_type: "mini dress", aesthetic: "partywear", default_color: "#db2777", secondary_color: "#fde047", fabric: "metallic", pattern: "polka", silhouette: "fitted", layer_slot: "dress", is_featured: true },
  { slug: "tailored-jumpsuit", category: "dresses", name: "Monochrome Tailored Jumpsuit", sub_type: "jumpsuit", aesthetic: "minimalist", default_color: "#18181b", secondary_color: "#e4e4e7", fabric: "linen", pattern: "solid", silhouette: "tailored", layer_slot: "dress", is_featured: true },
  { slug: "maxi-resort-dress", category: "dresses", name: "Sunset Ombre Maxi Dress", sub_type: "maxi dress", aesthetic: "bohemian", default_color: "#fb7185", secondary_color: "#fbbf24", fabric: "chiffon", pattern: "ombre", silhouette: "flared", layer_slot: "dress" },
  // Indian Fashion
  { slug: "kanchipuram-saree", category: "indian", name: "Royal Kanchipuram Silk Saree", sub_type: "saree", aesthetic: "indian traditional", default_color: "#9d174d", secondary_color: "#f59e0b", fabric: "silk", pattern: "embroidered", silhouette: "draped", layer_slot: "indian", is_featured: true },
  { slug: "organza-saree", category: "indian", name: "Pastel Floral Organza Saree", sub_type: "saree", aesthetic: "elegant", default_color: "#fbcfe8", secondary_color: "#fef3c7", fabric: "chiffon", pattern: "floral", silhouette: "draped", layer_slot: "indian", is_featured: true },
  { slug: "bridal-lehenga", category: "indian", name: "Zardozi Mirror Lehenga", sub_type: "lehenga", aesthetic: "royal", default_color: "#7f1d1d", secondary_color: "#fbbf24", fabric: "velvet", pattern: "paisley", silhouette: "flared", layer_slot: "indian", is_featured: true },
  { slug: "anarkali-gown", category: "indian", name: "Ivory Embroidered Anarkali", sub_type: "anarkali", aesthetic: "indian traditional", default_color: "#fef3c7", secondary_color: "#d97706", fabric: "silk", pattern: "embroidered", silhouette: "flared", layer_slot: "indian", is_featured: true },
  { slug: "pastel-sharara", category: "indian", name: "Mint Festive Sharara Set", sub_type: "sharara set", aesthetic: "partywear", default_color: "#a7f3d0", secondary_color: "#f59e0b", fabric: "chiffon", pattern: "embroidered", silhouette: "wide", layer_slot: "indian", is_featured: true },
  { slug: "chikankari-kurti", category: "indian", name: "Lucknowi Chikankari Kurti", sub_type: "kurti", aesthetic: "minimalist", default_color: "#e0f2fe", secondary_color: "#f8fafc", fabric: "cotton", pattern: "embroidered", silhouette: "regular", layer_slot: "indian", is_featured: true },
  { slug: "festive-kurta", category: "indian", name: "Regal Bandhgala Kurta Set", sub_type: "kurta", aesthetic: "indian traditional", default_color: "#1e3a8a", secondary_color: "#fbbf24", fabric: "silk", pattern: "paisley", silhouette: "tailored", layer_slot: "indian", is_featured: true },
  { slug: "indo-western-cape", category: "indian", name: "Indo-Western Cape Co-ord", sub_type: "indo-western", aesthetic: "indo-western", default_color: "#4c1d95", secondary_color: "#f9a8d4", fabric: "satin", pattern: "geometric", silhouette: "tailored", layer_slot: "indian", is_featured: true },
  // Outerwear
  { slug: "oversized-blazer", category: "outerwear", name: "Seoul Tailored Blazer", sub_type: "blazer", aesthetic: "korean-inspired", default_color: "#27272a", secondary_color: "#a1a1aa", fabric: "cotton", pattern: "solid", silhouette: "oversized", layer_slot: "outerwear", is_featured: true },
  { slug: "vintage-denim-jacket", category: "outerwear", name: "Washed Denim Jacket", sub_type: "denim jacket", aesthetic: "vintage", default_color: "#4b6b94", secondary_color: "#dbeafe", fabric: "denim", pattern: "solid", silhouette: "regular", layer_slot: "outerwear", is_featured: true },
  { slug: "moto-leather-jacket", category: "outerwear", name: "Obsidian Leather Jacket", sub_type: "leather jacket", aesthetic: "grunge", default_color: "#18181b", secondary_color: "#71717a", fabric: "leather", pattern: "solid", silhouette: "fitted", layer_slot: "outerwear", is_featured: true },
  { slug: "london-trench", category: "outerwear", name: "Camel Belted Trench Coat", sub_type: "trench coat", aesthetic: "dark academia", default_color: "#b08968", secondary_color: "#7f5539", fabric: "cotton", pattern: "solid", silhouette: "tailored", layer_slot: "outerwear", is_featured: true },
  { slug: "cloud-puffer", category: "outerwear", name: "Glacier Cropped Puffer", sub_type: "puffer jacket", aesthetic: "sporty", default_color: "#bae6fd", secondary_color: "#f8fafc", fabric: "satin", pattern: "solid", silhouette: "oversized", layer_slot: "outerwear" },
  // Footwear
  { slug: "chunky-sneakers", category: "footwear", name: "Cloud Chunky Sneakers", sub_type: "sneakers", aesthetic: "streetwear", default_color: "#f8fafc", secondary_color: "#6366f1", fabric: "leather", pattern: "solid", silhouette: "regular", layer_slot: "footwear", is_featured: true },
  { slug: "strappy-heels", category: "footwear", name: "Metallic Strappy Heels", sub_type: "heels", aesthetic: "partywear", default_color: "#e2e8f0", secondary_color: "#f59e0b", fabric: "metallic", pattern: "solid", silhouette: "fitted", layer_slot: "footwear", is_featured: true },
  { slug: "combat-boots", category: "footwear", name: "Midnight Ankle Boots", sub_type: "ankle boots", aesthetic: "goth", default_color: "#18181b", secondary_color: "#52525b", fabric: "leather", pattern: "solid", silhouette: "regular", layer_slot: "footwear", is_featured: true },
  { slug: "penny-loafers", category: "footwear", name: "Heritage Leather Loafers", sub_type: "loafers", aesthetic: "old money", default_color: "#3f2e21", secondary_color: "#d4a373", fabric: "leather", pattern: "solid", silhouette: "regular", layer_slot: "footwear", is_featured: true },
  { slug: "embroidered-juttis", category: "footwear", name: "Golden Bridal Juttis", sub_type: "traditional footwear", aesthetic: "indian traditional", default_color: "#f59e0b", secondary_color: "#9d174d", fabric: "silk", pattern: "embroidered", silhouette: "regular", layer_slot: "footwear", is_featured: true },
];

export const LOCAL_ACCESSORIES: AccessoryDTO[] = [
  { slug: "wire-spectacles", name: "Wireframe Spectacles", accessory_type: "glasses", slot: "eyes", default_color: "#d4af37", material: "metallic", aesthetic: "dark academia" },
  { slug: "aviator-shades", name: "Retro Aviator Sunglasses", accessory_type: "sunglasses", slot: "eyes", default_color: "#18181b", material: "metallic", aesthetic: "vintage" },
  { slug: "pearl-necklace", name: "Layered Pearl Necklace", accessory_type: "necklace", slot: "neck", default_color: "#f8fafc", material: "metallic", aesthetic: "quiet luxury" },
  { slug: "choker-set", name: "Gold Kundan Choker", accessory_type: "necklace", slot: "neck", default_color: "#f59e0b", material: "metallic", aesthetic: "indian traditional" },
  { slug: "jhumka-earrings", name: "Heritage Gold Jhumkas", accessory_type: "earrings", slot: "ears", default_color: "#fbbf24", material: "metallic", aesthetic: "indian traditional" },
  { slug: "hoop-earrings", name: "Sculpted Gold Hoops", accessory_type: "earrings", slot: "ears", default_color: "#eab308", material: "metallic", aesthetic: "minimalist" },
  { slug: "bangles-stack", name: "Bridal Gold Bangles", accessory_type: "bangles", slot: "wrist", default_color: "#f59e0b", material: "metallic", aesthetic: "royal" },
  { slug: "smart-watch", name: "Minimal Luxury Watch", accessory_type: "watch", slot: "wrist", default_color: "#cbd5e1", material: "metallic", aesthetic: "old money" },
  { slug: "studio-headphones", name: "Aura Over-Ear Headphones", accessory_type: "headphones", slot: "head", default_color: "#6366f1", material: "satin", aesthetic: "streetwear" },
  { slug: "bucket-hat", name: "Seoul Bucket Hat", accessory_type: "hat", slot: "head", default_color: "#27272a", material: "velvet", aesthetic: "korean-inspired" },
  { slug: "silk-hairband", name: "Pearl Satin Hairband", accessory_type: "hairband", slot: "head", default_color: "#fbcfe8", material: "satin", aesthetic: "coquette" },
  { slug: "mini-handbag", name: "Quilted Mini Handbag", accessory_type: "handbag", slot: "hand", default_color: "#ec4899", material: "leather", aesthetic: "partywear" },
  { slug: "structured-tote", name: "Parisian Tote Bag", accessory_type: "tote bag", slot: "hand", default_color: "#7f5539", material: "leather", aesthetic: "old money" },
  { slug: "silk-scarf", name: "Botanical Silk Scarf", accessory_type: "scarf", slot: "neck", default_color: "#0f766e", material: "silk", aesthetic: "bohemian" },
];
