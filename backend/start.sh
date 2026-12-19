#!/usr/bin/env sh
set -e

echo "Running BuddyAI database migrations..."
alembic upgrade head

echo "Starting BuddyAI FastAPI server on port ${PORT:-8000}..."
exec uvicorn app.main:app --host 0.0.0.0 --port "${PORT:-8000}" --proxy-headers --forwarded-allow-ips="*"
