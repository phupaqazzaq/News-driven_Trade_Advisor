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

RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc libpq-dev libcurl4 ca-certificates curl \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt \
    && pip install --no-cache-dir aiofiles psycopg2-binary

COPY backend/ ./backend/
COPY --from=frontend /build/dist ./frontend/dist
COPY start.sh .
RUN chmod +x start.sh && mkdir -p backend/db

EXPOSE 8000

CMD ["./start.sh"]
