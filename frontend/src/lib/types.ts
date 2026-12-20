export interface UserProfile {
  id: string;
  email: string;
  username: string;
  preferred_name: string;
  nickname?: string | null;
  profile_picture_url?: string | null;
  onboarding_completed: boolean;
  companion_name: string;
  primary_language: string;
  theme: "light" | "dark" | "system";
  memory_consent_enabled: boolean;
  voice_id: string;
}

export interface FaceParams {
  skinTone: string;
  undertone: "warm" | "neutral" | "cool" | "golden" | "olive" | "deep";
  skinTexture: number;
  faceShape: "oval" | "heart" | "round" | "square" | "diamond";
  eyeShape: "almond" | "round" | "hooded" | "upturned";
  eyeColor: string;
  eyeSize: number;
  eyebrowStyle: "soft" | "arched" | "straight" | "bold";
  noseSize: number;
  lipFullness: number;
  jawline: number;
  cheeks: number;
  chin: number;
  freckles: number;
  beautyMark: boolean;
}

export interface BodyParams {
  height: number;
  build: "petite" | "slim" | "balanced" | "athletic" | "curvy" | "broad";
  shoulderWidth: number;
  waistWidth: number;
  hipWidth: number;
}

export interface HairParams {
  style:
    | "female_long_wave"
    | "male_textured"
    | "side_swept_ombre"
    | "straight_long"
    | "wavy_long"
    | "curly_voluminous"
    | "coily_crown"
    | "bob_short"
    | "pixie_short"
    | "layered"
    | "ponytail"
    | "bun_sleek"
    | "braids"
    | "bangs_medium";
  color: string;
  highlightColor: string;
  highlightStrength: number;
  accessory: "none" | "hairband" | "clips" | "scrunchie" | "tiara";
}

export interface MakeupParams {
  preset: "none" | "natural" | "glam" | "artistic";
  foundation: number;
  blush: number;
  highlighter: number;
  contour: number;
  eyeshadow: number;
  eyeshadowColor: string;
  eyeliner: number;
  mascara: number;
  lipstickColor: string;
  lipstickOpacity: number;
  lipGloss: number;
}

export interface OutfitParams {
  top?: string | null;
  topColor?: string;
  topSecondary?: string;
  topPattern?: PatternType;
  topFabric?: FabricType;
  sleeveStyle?: "sleeveless" | "cap" | "short" | "elbow" | "long" | "bell";
  neckline?: "crew" | "vneck" | "sweetheart" | "off_shoulder" | "mandarin" | "square";
  garmentLength?: "cropped" | "regular" | "longline" | "mini" | "midi" | "maxi";
  embroidery?: "none" | "zardozi" | "floral_thread" | "mirror_work" | "minimal_trim";
  bottom?: string | null;
  bottomColor?: string;
  bottomPattern?: PatternType;
  dress?: string | null;
  dressColor?: string;
  dressSecondary?: string;
  dressPattern?: PatternType;
  dressFabric?: FabricType;
  indian?: string | null;
  indianColor?: string;
  indianSecondary?: string;
  indianPattern?: PatternType;
  indianFabric?: FabricType;
  outerwear?: string | null;
  outerwearColor?: string;
  footwear?: string | null;
  footwearColor?: string;
  accessories: string[];
  accentColor?: string;
  inspirationImageUrl?: string | null;
}

export type PatternType =
  | "solid"
  | "stripes"
  | "plaid"
  | "floral"
  | "polka"
  | "paisley"
  | "embroidered"
  | "geometric"
  | "ombre";

export type FabricType =
  | "cotton"
  | "silk"
  | "velvet"
  | "satin"
  | "denim"
  | "leather"
  | "chiffon"
  | "knit"
  | "linen"
  | "fleece"
  | "metallic";

export type PoseType =
  | "standing"
  | "relaxed"
  | "wave"
  | "walking"
  | "sitting"
  | "dancing"
  | "confident"
  | "thinking"
  | "cheer"
  | "runway"
  | "custom";

export type ExpressionType =
  | "happy"
  | "shy"
  | "laughing"
  | "angry"
  | "sleepy"
  | "surprised"
  | "excited"
  | "sad"
  | "smile"
  | "playful"
  | "caring"
  | "calm";

export interface CharacterData {
  id?: string;
  role: "avatar" | "buddy";
  gender?: "female" | "male";
  name: string;
  pose: PoseType;
  expression: ExpressionType;
  external_glb_url?: string | null;
  face_params: FaceParams;
  body_params: BodyParams;
  hair_params: HairParams;
  makeup_params: MakeupParams;
  outfit_params: OutfitParams;
  /** Stylized 3D live tweaks & accessory toggles that visibly update the 3D character */
  studio_tweaks?: {
    skinTint?: string | null;
    skinGlow?: number;
    skinWarmth?: number;
    eyeTint?: string | null;
    eyeGaze?: "center" | "left" | "right" | "up";
    hairTint?: string | null;
    hairTipTint?: string | null;
    hairOmbreStrength?: number;
    hairShine?: number;
    eyelashDark?: number;
    teethBright?: number;
    faceWidth?: number;
    cheekPuff?: number;
    jawForward?: number;
    browLift?: number;
    browDown?: number;
    eyeWide?: number;
    eyeSquint?: number;
    lipPout?: number;
    noseSneer?: number;
    smileAmount?: number;
    bodyWidth?: number;
    glassesStyle?: "none" | "clear" | "shades" | "gold" | "rose";
    headphones?: boolean;
    headband?: boolean;
    tiara?: boolean;
    earrings?: "none" | "hoops" | "jhumkas";
    necklace?: "none" | "choker" | "chain" | "pearls";
    bag?: "none" | "mini" | "tote";
    hat?: "none" | "bucket" | "beanie" | "cap";
  };
}

export interface ClothingItemDTO {
  slug: string;
  category: string;
  name: string;
  sub_type: string;
  aesthetic: string;
  default_color: string;
  secondary_color?: string;
  fabric: FabricType;
  pattern: PatternType;
  silhouette: string;
  layer_slot: "top" | "bottom" | "dress" | "indian" | "outerwear" | "footwear";
  is_featured?: boolean;
}

export interface AccessoryDTO {
  slug: string;
  name: string;
  accessory_type: string;
  slot: string;
  default_color: string;
  material: string;
  aesthetic: string;
}

export interface SavedOutfitDTO {
  id: string;
  character_role: "avatar" | "buddy" | "both";
  outfit_name: string;
  aesthetic: string;
  outfit_snapshot: OutfitParams;
  is_favourite?: boolean;
  created_at?: string;
}

export interface MemoryItem {
  id: string;
  category: string;
  key: string;
  value: string;
  source: string;
  consent_granted: boolean;
  is_enabled: boolean;
  updated_at?: string;
}

export interface MusicTrack {
  id: string;
  title: string;
  artist: string;
  mood: string;
  genre: string;
  language: string;
  bpm?: number;
  keyFreq?: number;
  chord?: number[];
  gradient: [string, string];
  playable_in_app: boolean;
  provider: string;
  spotify_search_url?: string;
  youtube_music_url?: string;
}
