#!/bin/sh
set -e
PORT=${PORT:-8000}
echo "=== Trade Advisor starting on port $PORT ==="
echo "Python: $(python --version)"
echo "Checking imports..."
python -c "import fastapi, uvicorn, sqlalchemy, yfinance, pandas, feedparser, vaderSentiment; print('all imports OK')"
echo "Starting uvicorn..."
exec uvicorn backend.main:app --host 0.0.0.0 --port "$PORT"
