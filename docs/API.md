# BuddyAI — REST API & WebSocket Documentation

Base URL (local): `http://localhost:8000`
Interactive Swagger/OpenAPI UI: `http://localhost:8000/docs`

All protected routes require `Authorization: Bearer <access_token>`.

## Health
- `GET /api/health` — Returns service status and server-side integration flags (`voice_realtime_configured`, `spotify_configured`).

## Authentication (`/api/auth`)
- `POST /api/auth/register` — Register user, auto-provision `user_preferences`, `ai_companion_profiles`, `voice_preferences`, `music_preferences`, `My Avatar`, and `My Buddy` characters.
- `POST /api/auth/login` — Authenticate by email or username; returns JWT access & refresh tokens.
- `POST /api/auth/refresh` — Rotate JWT access/refresh pair.
- `GET /api/auth/me` — Fetch current user summary.
- `DELETE /api/auth/account` — Permanently delete user account and all cascading personal data.

## Profile & Personalization (`/api/profile`)
- `GET /api/profile` — Full profile, preferences, AI companion persona, voice, and music preferences.
- `PUT /api/profile` — Update preferred name, nickname, profile picture, or companion name (syncs 3D character names).
- `POST /api/profile/onboarding` — Complete onboarding flow (names, language, voice, personality, genres, memory consent, transparency acknowledgement).
- `PUT /api/profile/preferences` — Update theme, language detection, slang adaptation, memory consent, favourite games.
- `PUT /api/profile/companion` — Tune humor, warmth, sarcasm, teasing toggle, energy, formality, manual language override.
- `PUT /api/profile/voice` — Update provider, voice ID, speaking rate, pitch, barge-in, auto-reconnect, noise suppression.

## 3D Characters (`/api/characters`)
- `GET /api/characters` — List user's characters (`avatar` and `buddy` plus saved presets).
- `GET /api/characters/{role}` — Fetch active `avatar` or `buddy` appearance parameters.
- `PUT /api/characters/{role}` — Update face, body, hair, makeup, outfit parameters, pose, expression, or `external_glb_url`.
- `POST /api/characters/presets` — Save an additional character appearance preset.
- `DELETE /api/characters/presets/{character_id}` — Delete a saved preset (cannot delete active primary character).

## Fashion Wardrobe & Custom Designer (`/api/wardrobe`)
- `GET /api/wardrobe/categories` — List clothing categories.
- `GET /api/wardrobe/items?category=&aesthetic=&search=` — Filter seeded catalog.
- `GET /api/wardrobe/accessories?aesthetic=` — Filter seeded accessories.
- `GET /api/wardrobe/designs` — List user's custom outfit designs.
- `POST /api/wardrobe/designs` — Create a custom outfit design.
- `DELETE /api/wardrobe/designs/{design_id}` — Delete a custom design.
- `POST /api/wardrobe/inspiration-upload` — Upload validated PNG/JPEG/WebP fashion inspiration image.
- `GET /api/wardrobe/saved-outfits` — List saved wardrobe ensembles.
- `POST /api/wardrobe/saved-outfits` — Save a complete outfit ensemble.
- `DELETE /api/wardrobe/saved-outfits/{outfit_id}` — Delete a saved ensemble.

## Voice-Only AI Companion (`/api/voice`)
- `GET /api/voice/status` — Check whether OpenAI Realtime API is configured server-side, supported languages, and privacy notice.
- `POST /api/voice/realtime-session` — Mint an ephemeral OpenAI Realtime WebRTC client secret (never exposes server API key). Returns `mode: "browser_fallback"` when key is unset.
- `POST /api/voice/turn` — Process a single spoken utterance for multilingual detection, safe slang adaptation, mood detection (explicit words only), and spoken persona reply.
- `POST /api/voice/language-correction` — Manually override or re-enable `auto` language detection.

## Consent-Based Memory (`/api/memory`)
- `GET /api/memory` — List all approved memories and global consent state.
- `POST /api/memory` — Create a memory (strictly rejects with `400` if `consent_granted` is not `true`).
- `PUT /api/memory/{memory_id}` — Edit or pause/resume an approved memory.
- `DELETE /api/memory/{memory_id}` — Delete a single memory.
- `DELETE /api/memory` — Clear all saved memories.

## Mood-Based Music Companion (`/api/music`)
- `GET /api/music/discover?mood=&language=&genre=` — Discover tracks clearly flagged `playable_in_app: true` (live synth) vs `false` (external authorized search links).
- `GET /api/music/preferences` — Fetch music preferences, favourite songs, favourite artists, playlists.
- `PUT /api/music/preferences` — Update genres, languages, styles, suggestion toggle.
- `POST /api/music/favourites/songs` / `DELETE /api/music/favourites/songs/{track_id}`
- `POST /api/music/favourites/artists`
- `POST /api/music/playlists` / `DELETE /api/music/playlists/{playlist_id}`
- `POST /api/music/feedback` — Record `like`, `dislike`, `skip`, or `played`.

## Multiplayer Games (`/api/games`)
- `GET /api/games/rooms` — List open public rooms.
- `POST /api/games/rooms` — Create a private or public room with generated 6-character code.
- `POST /api/games/rooms/{room_code}/join` — Join room by code.
- `GET /api/games/rooms/{room_code}` — Inspect room status and authoritative state.
- `POST /api/games/sessions` — Record finished game session & score.
- `GET /api/games/history` — User's match history.
- `GET /api/games/scoreboard` — Global leaderboard.
- `POST /api/games/invitations` — Create room/friend invitation.
- `GET /api/games/friends` — List friends.

### WebSocket Protocol: `WS /api/games/ws/{room_code}?token=<jwt>`

Client → Server:
```json
{ "type": "move", "move": { "index": 4 } }
{ "type": "reset" }
{ "type": "ping" }
```

Server → Client:
```json
{
  "type": "room_state",
  "room_code": "AB12CD",
  "game_type": "tic-tac-toe",
  "players": [{ "user_id": "...", "name": "Aarav", "slot": "p1" }],
  "state": { "board": ["", "", "", "", "X", "", "", "", ""], "turn": "O", "winner": null },
  "status": "active"
}
```
Invalid or out-of-turn moves emit `{ "type": "move_rejected", "message": "Not your turn." }`.
