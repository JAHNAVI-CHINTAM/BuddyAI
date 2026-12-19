# BuddyAI — System Architecture

BuddyAI is an immersive, voice-first AI companion world combining:
1. **Voice-Only AI Companion** (WebRTC OpenAI Realtime API with automatic server-side ephemeral key minting, plus transparent browser Web Speech API fallback when no API key is configured). Zero text chat UI.
2. **Realistic 3D Avatar & Buddy Creator** (Three.js / React Three Fiber with a custom anatomically proportioned human mesh hierarchy, facial morphing, hair systems, makeup shader/canvas overlays, poses, expressions, and GLTF/GLB pipeline readiness).
3. **Fashion Wardrobe & Custom Outfit Designer** (Extensive catalog covering Tops, Bottoms, Dresses, Indian Fashion, Outerwear, Footwear, Accessories across 25 fashion aesthetics, plus procedural PBR fabric textures, pattern synthesis, color/sleeve/neckline/length/layering customization, and reference image inspiration uploads).
4. **Playable Multiplayer Gaming World** (Authoritative FastAPI WebSocket server + deterministic game engines for Board, Card/Party, Word/Puzzle, and Casual games supporting AI, local 2-player, and private room-code online multiplayer).
5. **Mood-Based Music Companion** (14 moods, 14 styles, consent-based music preferences, playlists, favourites, Web Audio API gentle ambient preview synthesizer, and clear separation between playable previews and external authorized streaming links).
6. **Consent-Based Memory & Security** (Explicit opt-in memory storage, no raw voice recording retention, PBKDF2/bcrypt password hashing, JWT authentication, content moderation, and full account/data deletion).

## High-Level Diagram

```
┌──────────────────────────────────────────────────────────────────────┐
│                   Next.js 15 / React / TypeScript                    │
│  ┌──────────────┐ ┌───────────────┐ ┌────────────┐ ┌──────────────┐  │
│  │ Voice-Only   │ │ 3D Avatar &   │ │ Multiplayer│ │ Mood Music   │  │
│  │ Companion UI │ │ Fashion Studio│ │ Game Arena │ │ Discovery    │  │
│  │ (WebRTC +    │ │ (Three.js /   │ │ (WebSocket │ │ (Web Audio + │  │
│  │  Aura Orb)   │ │  R3F + PBR)   │ │  Client)   │ │  Auth Links) │  │
│  └──────┬───────┘ └───────┬───────┘ └─────┬──────┘ └──────┬───────┘  │
└─────────┼─────────────────┼───────────────┼───────────────┼──────────┘
          │ HTTPS / WebRTC  │ REST (JWT)    │ WSS (JWT)     │ REST
          ▼                 ▼               ▼               ▼
┌──────────────────────────────────────────────────────────────────────┐
│                    Python FastAPI Backend                            │
│  ┌──────────────┐ ┌───────────────┐ ┌────────────┐ ┌──────────────┐  │
│  │ Voice Router │ │ Characters &  │ │ Authoritat.│ │ Music, Auth, │  │
│  │ (Ephemeral   │ │ Wardrobe &    │ │ WS Game    │ │ Friends &    │  │
│  │  Tokens +    │ │ Uploads       │ │ Server +   │ │ Consent      │  │
│  │  Lang/Slang) │ │               │ │ AI Engines │ │ Memory       │  │
│  └──────┬───────┘ └───────┬───────┘ └─────┬──────┘ └──────┬───────┘  │
└─────────┼─────────────────┼───────────────┼───────────────┼──────────┘
          │                 │               │               │
          ▼                 ▼               ▼               ▼
   OpenAI Realtime    PostgreSQL /       In-Memory /     Spotify /
   API (server key)   SQLite + Uploads   Redis State     YouTube APIs
```

## Strict Voice-Only Principle
No chat bubbles, no message lists, no text-chat input fields, and no traditional messaging views exist anywhere in the companion screen. Voice interaction is represented through:
- Reactive 3D avatar expressions & lip-sync jaw motion
- Ambient audio-reactive aura ring
- Clear state badges: `Ready`, `Listening`, `Thinking`, `Speaking`, `Muted`, `Reconnecting`
- Immediate controls: Mic/Start, Mute, Interrupt (barge-in), End Session
- Language auto-detect chip with manual correction dropdown (no repetitive prompts)
- Transparent AI identity indicator ("AI Best Friend • Always transparent")

## 3D Character Pipeline
The runtime uses a bespoke anatomically proportioned procedural 3D human character rig built in Three.js/React Three Fiber (`RealisticHumanAvatar.tsx`), featuring:
- Sculpted skull, jawline, cheeks, chin, nose bridge/tip, eyes with iris/pupil/eyelids/specular catchlights, eyebrows, layered lips, ears, neck, collarbone, torso with waist/hip/shoulder shaping, articulated arms/hands/fingers, and legs/feet.
- Smooth parameter interpolation for face shape, eyes, nose, lips, jawline, cheeks, chin, freckles, beauty marks, skin tone/undertone/texture, height, and diverse body silhouettes.
- Hairstyles (straight, wavy, curly, coily, short/bob, medium, long, ponytail, bun, braids, layers, bangs/fringes, accessories) with color + highlight blending.
- Canvas-generated high-res PBR facial skin & makeup layer (foundation, blush, highlighter, contour, eyeshadow, eyeliner, mascara, lipstick, lip gloss, natural/glam/artistic presets).
- Fitted 3D layered garments (tops, bottoms, dresses, sarees/lehengas/anarkalis/kurtas, outerwear, footwear, glasses/sunglasses/jewellery/bags/hats/headphones) textured via procedural Canvas PBR maps (solid, stripes, plaid, floral, polka, paisley/embroidery, ombre, denim, silk, velvet, leather, satin, knit, metallic).
- Designed with a clean GLTF/GLB asset loader extension hook (`externalGlbUrl`) so production Blender/Ready Player Me/MetaHuman-compatible `.glb` rigs can replace or supplement procedural meshes without rewriting customization state.

## Database Architecture
Relational schema managed with SQLAlchemy + Alembic migrations, compatible with **PostgreSQL** (production, with optional `pgvector`) and **SQLite** (zero-config local development). All 22 required tables are modeled with foreign keys, constraints, and indexes.
