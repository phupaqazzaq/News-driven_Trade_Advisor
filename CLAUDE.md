# Trade Advisor — CLAUDE.md

## What this project is
A Python app that advises when to trade/invest in a given asset (stocks, ETFs, crypto).
Enter a ticker → get a **BUY / WAIT / SELL** verdict with a confidence score, indicator breakdown,
and a cited news reference panel showing every article that influenced the decision.

## How to run

```bash
# CLI (Phase 1 — fully working)
cd ~/Desktop/idwbp
python3 run.py SPY          # any ticker works: AAPL, BTC-USD, QQQ, etc.

# API server (Phase 2)
cd ~/Desktop/idwbp
python3 -m uvicorn backend.main:app --port 8000 --reload
```

## Python environment
- Uses the system `python3` at `/opt/anaconda3/bin/python3` (Python 3.12)
- Do NOT use `python` or `pip` — always use `python3` and `pip install` via the anaconda python
- All core deps are already installed: `yfinance`, `pandas`, `rich`, `feedparser`, `vaderSentiment`
- `transformers` (5.5.4) and `torch` are also installed → FinBERT is active by default

## Project structure

```
idwbp/
├── CLAUDE.md               ← you are here
├── PLAN.md                 ← original V1 roadmap (4 phases, all done)
├── v2_plan.md              ← Thai market support plan (6 phases, not started)
├── inefficient-part.md     ← pipeline bottleneck analysis + fix guide
├── run.py                  ← CLI entry point; also handles all rich terminal display
├── requirements.txt
└── backend/
    ├── data/
    │   ├── fetcher.py          ← yfinance wrappers: get_ohlcv(), get_info(), get_yahoo_news()
    │   ├── news.py             ← fetch_all(ticker, market) → routes US or Thai sources
    │   ├── set_tickers.py      ← SET50 list, detect_market(), normalize_ticker()
    │   └── thai_news/
    │       ├── settrade.py     ← Settrade RSS + scrape fallback
    │       ├── set_official.py ← SET.or.th RSS
    │       └── thai_media.py   ← Kaohoon, Bangkok Post, Thansettakij, Bangkokbiznews RSS
    └── analyzer/
        ├── technical.py        ← 7 indicators → (score 0-1, list[IndicatorVote])
        ├── sentiment.py        ← FinBERT/VADER + Thai translation via deep_translator
        ├── macro.py            ← US (VIX/10Y/SPY) or Thai (SETV/TH10Y/SETI) branch
        └── engine.py           ← combines all three → AnalysisResult; call engine.run(ticker)
```

## Signal engine weights
| Pillar | Weight | File |
|---|---|---|
| Technical analysis | 60% | `analyzer/technical.py` |
| News sentiment | 25% | `analyzer/sentiment.py` |
| Macro context | 15% | `analyzer/macro.py` |

Verdict thresholds: `>= 0.62` → BUY, `>= 0.42` → WAIT, `< 0.42` → SELL/AVOID

## News sources (fetch_all in news.py)
1. Yahoo Finance RSS + yfinance news API
2. Google News RSS (ticker + "stock market" search)
3. Seeking Alpha RSS

Each article gets: `sentiment`, `confidence`, `impact_weight` (HIGH/MEDIUM/LOW), `hours_ago`, `url`.

Impact weight logic: HIGH = under 6h old AND confidence > 80%; MEDIUM = under 24h AND > 65%; else LOW.

## Sentiment model
- Primary: **FinBERT** (`ProsusAI/finbert`) — finance-tuned BERT, labels: bullish/bearish/neutral
- Fallback: **VADER** (automatic if transformers/torch not available)
- Model is loaded lazily on first call and cached for the session
- Check which is active: `from backend.analyzer.sentiment import using_finbert`

## Key data types

```python
# engine.py
@dataclass
class AnalysisResult:
    ticker, info, verdict, verdict_color, composite_score, confidence_pct,
    tech_score, tech_votes, sentiment_score, articles, macro, suggested_action

# technical.py
@dataclass
class IndicatorVote:
    name: str        # "RSI", "MACD", "SMA200", "SMA50", "Bollinger", "Volume", "ADX"
    value: float
    vote: int        # -1 bearish | 0 neutral | +1 bullish
    label: str

# macro.py
@dataclass
class MacroSignal:
    vix, vix_vote, yield_10y, yield_change_30d, yield_vote,
    market_trend_vote, score, summary
```

## What's built vs what's next

### V1 — Complete ✅
- **Phase 1 ✅** — Full CLI: data fetching, 7 technical indicators, multi-source news, FinBERT sentiment, macro analysis, rich terminal output with cited references table
- **Phase 2 ✅** — FastAPI backend (`backend/main.py`), SQLite DB (`backend/db/`), APScheduler hourly refresh (`backend/scheduler.py`)
- **Phase 3 ✅** — React + TailwindCSS frontend (`frontend/`): VerdictCard, PriceChart (Recharts), IndicatorPanel, KeyDrivers, NewsReferences (filterable), WatchlistPanel drawer
- **Phase 4 ✅** — Email alerts on verdict change, PostgreSQL support, Dockerfile (multi-stage), docker-compose, Railway deploy config

### Next — Efficiency fixes (do this before V2)
The pipeline is fully sequential. Independent steps wait in line unnecessarily.
Three bottlenecks documented in `inefficient-part.md`:
1. News sources fetched one by one → parallelize with `ThreadPoolExecutor`
2. FinBERT called per article → batch all headlines into one forward pass
3. Engine steps chained sequentially → run `fetch_all` + `macro` + `get_ohlcv` in parallel

**All four efficiency fixes implemented. ✅**

### V2 — Thai market support (planned, not started)
Full plan in `v2_plan.md`. Summary:
- SET ticker auto-detection and normalization (`ADVANC` → `ADVANC.BK`)
- Settrade news source (RSS first, HTTP scrape fallback)
- Additional Thai news: SET official, Kaohoon, Bangkok Post, Thansettakij
- Thai headline translation → English before FinBERT scoring
- Thai macro: SET index, SETV, Thai 10Y yield, foreign net flow
- Frontend: Thai quick-picks tab, SET market badge, THB currency display

**V2 implemented. ✅ Efficiency fixes were done first.**

## Running the full stack (Phase 3)
```bash
# Terminal 1 — backend
cd ~/Desktop/idwbp
python3 -m uvicorn backend.main:app --port 8000 --reload

# Terminal 2 — frontend
cd ~/Desktop/idwbp/frontend
npm run dev
# Open http://localhost:5173
```

## Frontend structure
```
frontend/src/
├── App.jsx                     # Main layout, state, search + dashboard
├── api.js                      # All axios calls (analyze, chart, watchlist, history)
├── index.css                   # Tailwind base + dark scrollbar
└── components/
    ├── TickerSearch.jsx         # Input + quick-pick suggestions
    ├── VerdictCard.jsx          # Big BUY/WAIT/SELL badge + score bars + watchlist button
    ├── PriceChart.jsx           # Recharts chart with close/SMA50/SMA200, period selector
    ├── IndicatorPanel.jsx       # 7 indicator votes with colored dots
    ├── KeyDrivers.jsx           # Top 5 articles with sentiment/impact badges + links
    ├── NewsReferences.jsx       # Full article list, filter by bullish/bearish/neutral
    └── WatchlistPanel.jsx       # Slide-in drawer, shows latest verdict per ticker
```

## Vite proxy config
All `/analyze`, `/history`, `/news`, `/watchlist`, `/chart` calls are proxied to `http://localhost:8000` (dev only).

## Phase 4 — Production

### Run with Docker (single container, everything included)
```bash
cp .env.example .env          # fill in any optional vars
docker compose up --build
# Visit http://localhost:8000 — FastAPI serves both the API and the React build
```

### Deploy to Railway
**Live URL: https://trade-advisor-production-d49d.up.railway.app**

To redeploy after changes:
```bash
git push origin main
railway up --detach --service trade-advisor
```

Key Railway config notes:
- `railway.toml` uses `builder = "dockerfile"` — Railway builds the multi-stage Dockerfile directly
- Health check hits `/health` (not `/`) — root `/` serves the React SPA
- `PORT=8000` is set in Railway env vars; Dockerfile CMD hardcodes port 8000
- Do NOT switch builder back to `nixpacks` — it ignores the Dockerfile and `$PORT` won't expand

To deploy fresh:
1. Push repo to GitHub
2. New Railway project → "Deploy from GitHub repo"
3. Railway reads `railway.toml` automatically
4. Add env vars in Railway dashboard (DATABASE_URL for PostgreSQL, email vars for alerts)

### PostgreSQL (production)
Set `DATABASE_URL=postgresql://user:password@host:5432/tradeadvisor` in `.env` or Railway.
The app detects the URL prefix and switches drivers automatically.

### Email alerts
Set in `.env` or Railway dashboard:
```
ALERT_EMAIL_FROM=you@gmail.com
ALERT_EMAIL_PASSWORD=<Gmail App Password>
ALERT_EMAIL_TO=you@gmail.com
```
An HTML alert fires whenever a watchlist ticker's verdict changes (WAIT→BUY, BUY→SELL, etc.).

### New Phase 4 files
| File | Purpose |
|---|---|
| `Dockerfile` | Multi-stage: Node builds React, Python runs backend + serves static |
| `docker-compose.yml` | Single-service stack with SQLite volume; PostgreSQL service commented in |
| `railway.toml` | Railway build + deploy config |
| `.env.example` | Template for all env vars |
| `.gitignore` | Excludes .env, *.db, node_modules, dist |
| `backend/alerts.py` | HTML email sender for verdict changes |
| `backend/scheduler.py` | Updated: detects verdict change, calls alerts.py |
| `backend/db/database.py` | Updated: reads DATABASE_URL from env, supports PostgreSQL |
| `backend/main.py` | Updated: serves `frontend/dist` as SPA when dist/ exists |

## API endpoints
| Method | Path | Description |
|---|---|---|
| GET | `/health` | Health check — returns `{"status":"ok","version":"2.0.0"}` |
| GET | `/analyze/{ticker}` | Full analysis — cached 5 min, `?force=true` to bypass |
| GET | `/history/{ticker}` | Past signals (summary), `?limit=20` |
| GET | `/history/{ticker}/full` | Past signals with full article list, `?limit=5` |
| GET | `/news/{ticker}` | News-only fetch + sentiment, no price analysis |
| GET | `/watchlist` | All watchlist tickers + latest signal |
| POST | `/watchlist/{ticker}` | Add ticker to watchlist |
| DELETE | `/watchlist/{ticker}` | Remove ticker from watchlist |
| GET | `/chart/{ticker}` | OHLCV + SMA50/SMA200, `?period=1mo\|3mo\|6mo\|1y\|2y` |

Interactive docs at **http://localhost:8000/docs** when server is running.

`/` and all unmatched routes serve the React SPA (`frontend/dist/index.html`).

## DB location
`backend/db/signals.db` — SQLite, two tables: `signals`, `watchlist`

## Conventions
- All backend modules use relative imports (`from ..data.fetcher import ...`)
- `run.py` uses absolute imports (`from backend.analyzer.engine import run`)
- All network calls have try/except and return safe defaults on failure — never crash on a bad ticker or network timeout
- No comments unless the WHY is non-obvious
- Score convention: all pillar scores are 0–1 where 0 = fully bearish, 1 = fully bullish
