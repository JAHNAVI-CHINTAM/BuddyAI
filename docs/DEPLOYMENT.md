# BuddyAI — Production Deployment Guide

BuddyAI ships ready to deploy using **Docker Compose**, **Render + Vercel**, or **Railway**.

> **Important Security Rule**: Never expose secret API keys (`OPENAI_API_KEY`, `BUDDYAI_SECRET_KEY`, `SPOTIFY_CLIENT_SECRET`, `YOUTUBE_API_KEY`) in frontend env vars. Only `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_WS_URL` belong on the frontend.

---

## Option 1: One-Click Cloud Stack (Render Blueprint — Full Stack)
Uses [render.yaml](../render.yaml) to deploy **PostgreSQL + FastAPI backend + Next.js frontend** together.

1. Push this repo to GitHub.
2. In Render, click **New → Blueprint** and select the repo.
3. Render automatically provisions:
   - `buddyai-db` (managed PostgreSQL)
   - `buddyai-api` (FastAPI Docker service running `alembic upgrade head` on boot, healthcheck `/api/health`)
   - `buddyai-web` (Next.js standalone Docker service)
4. Update `CORS_ORIGINS` on `buddyai-api` to your live frontend URL, and update `NEXT_PUBLIC_API_URL` / `NEXT_PUBLIC_WS_URL` on `buddyai-web` to your live backend URL (then redeploy `buddyai-web` since `NEXT_PUBLIC_*` vars are baked at build time).
5. Optionally add `OPENAI_API_KEY` on `buddyai-api` for low-latency WebRTC OpenAI Realtime voice.

---

## Option 2: Vercel (Frontend) + Render or Railway (Backend)
Best for global CDN edge speed on the frontend.

### Backend (Railway or Render)
- **Railway**: Create a service from `backend/`. [backend/railway.json](../backend/railway.json) auto-detects the Dockerfile and `/api/health` healthcheck.
- **Render**: Create a Docker Web Service from `backend/` using [backend/Dockerfile](../backend/Dockerfile).
- Add a managed **PostgreSQL** plugin and set:
  ```env
  BUDDYAI_ENV=production
  BUDDYAI_DEBUG=false
  BUDDYAI_SECRET_KEY=<generate-64-random-chars>
  DATABASE_URL=<postgres-connection-url>   # postgres:// and postgresql:// are auto-normalized!
  CORS_ORIGINS=https://your-app.vercel.app
  CORS_ORIGIN_REGEX=https://.*\.vercel\.app
  OPENAI_API_KEY=<optional-server-side-key>
  ```
- Generate a secure secret key:
  ```bash
  python -c "import secrets; print(secrets.token_urlsafe(48))"
  ```

### Frontend (Vercel)
1. Import the GitHub repo in Vercel and set **Root Directory** to `frontend`.
2. [frontend/vercel.json](../frontend/vercel.json) configures security headers and `Permissions-Policy: microphone=(self)` automatically.
3. Set Environment Variables:
   - `NEXT_PUBLIC_API_URL=https://your-backend-url`
   - `NEXT_PUBLIC_WS_URL=wss://your-backend-url` *(optional — automatically derived from `NEXT_PUBLIC_API_URL`)*
4. Deploy! HTTPS is enabled automatically (required by browsers for microphone access).

---

## Option 3: Docker Compose (VPS / Self-Hosted)
Uses [docker-compose.yml](../docker-compose.yml) with **PostgreSQL 16 + Redis 7 + FastAPI + Next.js** and persistent volumes.

```bash
cp .env.example .env
# Edit .env and set strong POSTGRES_PASSWORD and BUDDYAI_SECRET_KEY
# Plus production CORS_ORIGINS, NEXT_PUBLIC_API_URL, NEXT_PUBLIC_WS_URL
docker compose up -d --build
```
Verify health:
```bash
curl http://localhost:8000/api/health
```
Put a reverse proxy (Caddy, Nginx, or Cloudflare Tunnel) in front for HTTPS/WSS termination.

---

## Required / Optional External Services

| Service | Env Variable(s) | Purpose | Without Key |
| --- | --- | --- | --- |
| **OpenAI Realtime API** | `OPENAI_API_KEY`, `OPENAI_REALTIME_MODEL`, `OPENAI_REALTIME_VOICE` | Low-latency WebRTC voice-to-voice | Browser Web Speech API + backend multilingual persona engine |
| **PostgreSQL** | `DATABASE_URL` | Production relational database (22 tables) | Local SQLite auto-created |
| **Redis** *(optional)* | `REDIS_URL` | Multi-worker WebSocket scaling | Single-worker in-memory room hub |
| **S3-Compatible Storage** *(optional)* | `S3_BUCKET`, `S3_REGION`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | Persistent uploads & `.glb` assets | Local `/app/uploads` volume |
| **Spotify Web API** *(optional)* | `SPOTIFY_CLIENT_ID`, `SPOTIFY_CLIENT_SECRET` | Licensed catalog search & playback SDK | Curated discovery + authorized Spotify links + live synth |
| **YouTube Data API v3** *(optional)* | `YOUTUBE_API_KEY` | Official video discovery links | Authorized YouTube Music search links |

## Pre-Deploy Checklist
- [ ] `BUDDYAI_ENV=production` and `BUDDYAI_DEBUG=false`
- [ ] `BUDDYAI_SECRET_KEY` set to a unique random 48–64+ char secret (startup fails closed if default dev key is left in production)
- [ ] `CORS_ORIGINS` matches your exact frontend HTTPS origin
- [ ] HTTPS/WSS enabled (required for `getUserMedia` microphone access & `wss://` games)
- [ ] Database migrations verified (`alembic upgrade head` runs automatically in `backend/start.sh`)
- [ ] Automated CI green (`.github/workflows/ci.yml`: `pytest` + `tsc --noEmit` + `next build`)
