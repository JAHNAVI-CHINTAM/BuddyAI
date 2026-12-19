# BuddyAI — Premium AI Companion World

> Not an ordinary chatbot. An immersive, voice-first AI companion world where users create realistic 3D human avatars, customize their AI best friend, talk strictly through natural voice conversations, design fashionable outfits, play multiplayer games, and discover music based on their moods.

## Highlights

- **Voice-Only AI Companion (`/voice`)** — Zero chat bubbles, zero message lists, zero texting screens. Real-time WebRTC integration with OpenAI Realtime API (ephemeral server-minted tokens — no keys in frontend) plus graceful browser Web Speech API fallback, audio-reactive visualizer, listening/thinking/speaking/muted/reconnecting indicators, mute, barge-in interrupt, end-call, and live 3D avatar lip sync.
- **Automatic Multilingual & Slang Adaptation** — Auto-detects English, Telugu, Hindi, Tamil, Kannada, Malayalam, Korean, Spanish, and mixed code-switching (`Telugu + English`, `Hindi + English`, `Tamil + English`). Manual override supported anytime. Filters offensive slang and never infers identity from accent.
- **Realistic 3D Human Avatar & Buddy Creators (`/studio/avatar`, `/studio/buddy`)** — Built with Three.js procedural anatomically proportioned human meshes, Canvas PBR skin & makeup textures, 11 hairstyles + highlights + hair accessories, diverse body silhouettes, poses, expressions, front/side/back/face/full camera presets, and external `.glb` GLTF rig hook.
- **Fashion Wardrobe & Custom Outfit Designer (`/studio/wardrobe`, `/studio/designer`, `/studio/outfits`)** — Extensive catalog covering Tops, Bottoms, Dresses & One-Piece, Indian Fashion (Sarees, Lehengas, Anarkalis, Kurtis, Kurtas, Shararas, Indo-Western), Outerwear, Footwear, and Accessories across 25 fashion aesthetics. Live procedural PBR pattern & fabric designer with sleeves, necklines, length, embroidery borders, and inspiration image upload.
- **Playable Multiplayer Gaming World (`/games`)** — 15 real playable games (Connect Four, Tic-Tac-Toe, Chess, Ludo Star Race, Battleship Radar, ColorCard UNO-style, Memory Match, Trivia Battles, Would You Rather, Truth or Dare, Word Chain, Word Scramble, Riddles, Rock Paper Scissors, Reaction Challenge) with AI companion mode, local 2-player, and private room-code online WebSocket sync.
- **Mood-Based Music Companion (`/music`, `/music/player`)** — 14 moods, 14 styles, original Web Audio API live ambient soundscapes (playable directly in-app), authorized Spotify & YouTube Music discovery links (clearly separated from playable previews), favourites, and playlists.
- **Consent-Based Memory & Security (`/settings`)** — PBKDF2-HMAC-SHA256 password hashing, HS256 JWT tokens, explicit opt-in memory storage (edit/pause/delete anytime), no raw voice storage by default, content moderation filter, AI transparency notice, and full cascading account deletion.

## Quick Start (Local Development)

### 1. Environment Variables
```bash
cp .env.example .env
cp .env.example frontend/.env.local
```
Leave `OPENAI_API_KEY` blank for instant local voice mode, or add your server-side key to enable true WebRTC OpenAI Realtime voice. **Never put secret API keys in `NEXT_PUBLIC_*` variables.**

### 2. Run the Backend (FastAPI + SQLAlchemy + WebSockets)
```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
- Interactive OpenAPI docs: `http://localhost:8000/docs`
- SQLite DB (`backend/buddyai.db`) auto-initializes and seeds all categories, clothing items, and accessories on startup.
- For production PostgreSQL: set `DATABASE_URL=postgresql+psycopg://user:pass@host:5432/buddyai` and run `alembic upgrade head`.

### 3. Run the Frontend (Next.js 15 + React 19 + TypeScript + Three.js)
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:3000`.

### 4. Run Automated Tests
```bash
cd backend
pytest -v
```

## Documentation
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — System design, voice-only principle, 3D pipeline, and database architecture
- [docs/API.md](docs/API.md) — Complete REST API & WebSocket event reference
- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) — Production deployment & required external services
- [docs/STATUS.md](docs/STATUS.md) — Honest matrix of implemented features, external-key integrations, and known limitations
