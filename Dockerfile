# ── Stage 1: Build the React frontend ────────────────────────────────────────
FROM node:20-alpine AS frontend
WORKDIR /build
COPY frontend/package*.json ./
RUN npm ci --silent
COPY frontend/ .
RUN npm run build

# ── Stage 2: Python backend + static files ────────────────────────────────────
FROM python:3.12-slim
WORKDIR /app

# System deps (needed by some Python packages)
RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc libpq-dev curl \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt \
    && pip install --no-cache-dir aiofiles psycopg2-binary

# Copy backend source
COPY backend/ ./backend/

# Copy built frontend into place so FastAPI serves it
COPY --from=frontend /build/dist ./frontend/dist

# SQLite storage directory
RUN mkdir -p backend/db

EXPOSE 8000

# PORT env var is set by Railway/Render; default 8000 for local Docker
CMD uvicorn backend.main:app --host 0.0.0.0 --port ${PORT:-8000}
