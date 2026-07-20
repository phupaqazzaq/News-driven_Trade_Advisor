---
aliases:
  - V1 Roadmap
  - Trade Advisor Plan
tags:
  - project/trade-advisor
  - doc/roadmap
version: v1
status: complete
created: 2026-05-15
---

> [!success] Status — V1 shipped
> All four phases below are **complete**. This note is kept as the original roadmap of record.
> See [[Trade Advisor — Home]] for the live project map.

# Trade Advisor App — Project Plan

## What It Does
You enter a ticker (e.g. `SPY`, `AAPL`, `BTC-USD`).  
The app analyzes historical price data, technical indicators, and live news sentiment,  
then returns a clear verdict: **BUY / WAIT / SELL** with a confidence score, plain-English reasoning,  
and a **cited news reference panel** showing every article that influenced the decision — including  
the source, publish time, headline, sentiment label, and a direct link to read the full article.

---

## Tech Stack

| Layer | Choice | Why |
|---|---|---|
| Language | Python 3.11+ | Best ecosystem for finance + ML |
| Data | `yfinance` | Free Yahoo Finance data, no API key needed |
| Technical Analysis | `pandas-ta` | 130+ indicators, one import |
| News Sentiment | `transformers` (FinBERT) | Finance-tuned BERT model, much better than generic NLP |
| Backend API | `FastAPI` | Async, auto-docs, fast |
| Frontend | React + TailwindCSS | Clean dashboard UI |
| Database | SQLite (dev) → PostgreSQL (prod) | Store history of signals |
| Scheduler | `APScheduler` | Auto-refresh signals every hour |
| Charts | `Recharts` (frontend) | Interactive price + indicator charts |

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────┐
│                        FRONTEND                         │
│  React Dashboard                                        │
│  - Ticker search                                        │
│  - BUY/WAIT/SELL badge + confidence %                   │
│  - Price chart with indicators overlaid                 │
│  - News feed with sentiment scores                      │
│  - Signal history log                                   │
└──────────────────────┬──────────────────────────────────┘
                       │ REST API
┌──────────────────────▼──────────────────────────────────┐
│                    FASTAPI BACKEND                       │
│  /analyze/{ticker}   →  runs full analysis pipeline     │
│  /history/{ticker}   →  past signals from DB            │
│  /news/{ticker}      →  latest headlines + sentiment    │
└───┬───────────────────────────────────────┬─────────────┘
    │                                       │
┌───▼────────────────┐          ┌───────────▼─────────────┐
│  DATA LAYER        │          │  SIGNAL ENGINE           │
│  yfinance          │          │  Technical score (60%)   │
│  - OHLCV history   │─────────▶│  Sentiment score (25%)  │
│  - Company info    │          │  Macro score (15%)       │
│  Yahoo Finance RSS │          │  → Final verdict         │
│  - News headlines  │          └─────────────────────────┘
└────────────────────┘
```

---

## Signal Engine (The Core Logic)

The verdict is a weighted score from 3 pillars:

### 1. Technical Analysis (60% weight)
Run on the last 2 years of daily OHLCV data:

| Indicator | Signal Logic |
|---|---|
| **RSI (14)** | < 30 → bullish, > 70 → bearish |
| **MACD** | Cross above signal line → bullish |
| **200-day SMA** | Price above → bullish trend |
| **50-day SMA** | Price above → short-term bullish |
| **Bollinger Bands** | Price near lower band → potential buy |
| **Volume** | Rising volume on up days → confirms trend |
| **ADX (14)** | > 25 → strong trend exists |

Each indicator votes +1 (bullish), 0 (neutral), or -1 (bearish).  
Technical score = average of all votes, normalized to [0, 1].

### 2. News Sentiment (25% weight)

**Sources pulled (multi-source, not just Yahoo Finance):**

| Source | Method | Why |
|---|---|---|
| Yahoo Finance | RSS feed per ticker | Fast, free, ticker-specific |
| Reuters / AP (via NewsAPI) | Keyword search on ticker name | Major wire services, high credibility |
| Seeking Alpha | RSS per ticker | Analyst-written, market-moving |
| Google News | RSS search | Broad coverage, catches anything missed |
| SEC EDGAR | EDGAR RSS (8-K filings) | Official company announcements |

**Per-article data stored:**
```json
{
  "headline": "Fed signals more rate hikes, S&P futures drop",
  "source": "Reuters",
  "published_at": "2026-05-15T08:42:00Z",
  "url": "https://reuters.com/...",
  "sentiment": "bearish",
  "confidence": 0.91,
  "impact_weight": "HIGH",
  "summary": "Federal Reserve officials indicated additional rate increases..."
}
```

- Each headline is scored by **FinBERT**: `bullish` / `neutral` / `bearish` + confidence %
- Articles are ranked by **impact weight**: recency × source credibility × confidence
- Top 5 most impactful articles are flagged as **"Key Drivers"** of the verdict
- Sentiment score = weighted average across all articles, not just a count

### 3. Macro Context (15% weight)
- S&P 500 trend (if analyzing individual stocks — is the market itself healthy?)
- VIX level: > 30 = high fear → caution weight increases
- 10-year Treasury yield trend (rising sharply = headwind for equities)

### Final Verdict

```
composite_score = (tech * 0.60) + (sentiment * 0.25) + (macro * 0.15)

score >= 0.62  →  ✅ BUY      (conditions favor entry)
score >= 0.42  →  ⏳ WAIT     (mixed signals, hold off)
score <  0.42  →  🚫 SELL / AVOID
```

---

## Project Folder Structure

```
idwbp/
├── backend/
│   ├── main.py              # FastAPI app entry point
│   ├── analyzer/
│   │   ├── technical.py     # All indicator calculations
│   │   ├── sentiment.py     # FinBERT news scoring
│   │   ├── macro.py         # VIX, market trend
│   │   └── engine.py        # Combines the three scores
│   ├── data/
│   │   ├── fetcher.py       # yfinance wrapper
│   │   └── news.py          # Multi-source news aggregator + article parser
│   ├── db/
│   │   ├── models.py        # SQLAlchemy models
│   │   └── signals.db       # SQLite file
│   └── scheduler.py         # Hourly auto-refresh
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── components/
│   │   │   ├── TickerSearch.jsx
│   │   │   ├── VerdictCard.jsx       # The BUY/WAIT/SELL badge + confidence
│   │   │   ├── PriceChart.jsx
│   │   │   ├── IndicatorPanel.jsx
│   │   │   ├── NewsReferences.jsx    # Cited sources panel (NEW)
│   │   │   └── KeyDrivers.jsx        # Top 5 most impactful articles (NEW)
│   │   └── api.js           # Axios calls to backend
│   └── package.json
├── requirements.txt
└── README.md
```

---

## Development Phases

### Phase 1 — Data + Signal Engine (Week 1)
- [ ] Set up Python environment, install dependencies
- [ ] Build `fetcher.py`: pull OHLCV from yfinance
- [ ] Build `technical.py`: compute all 7 indicators, return vote scores
- [ ] Build `news.py`: parse Yahoo Finance RSS feed
- [ ] Build `sentiment.py`: load FinBERT, score headlines
- [ ] Build `engine.py`: combine scores into final verdict
- [ ] Write CLI test: `python engine.py SPY` prints verdict to terminal

### Phase 2 — Backend API (Week 2)
- [ ] FastAPI app with `/analyze/{ticker}` endpoint
- [ ] SQLite integration: save every verdict with timestamp
- [ ] `/history/{ticker}` endpoint returning past signals
- [ ] Input validation (invalid tickers, rate limiting)
- [ ] Add APScheduler to auto-refresh top watchlist tickers hourly

### Phase 3 — Frontend Dashboard (Week 3)
- [ ] React app scaffold with TailwindCSS
- [ ] Ticker search bar
- [ ] `VerdictCard`: big colored badge (green/yellow/red) + confidence %
- [ ] Scrollable explanation of WHY (which indicators voted which way)
- [ ] Price chart (last 6 months) with SMA lines overlaid
- [ ] `KeyDrivers` panel: top 5 articles that most influenced the verdict, each showing:
  - Outlet logo / name + publish timestamp
  - Headline (clickable → opens original article)
  - Sentiment pill: green **BULLISH** / red **BEARISH** / grey **NEUTRAL**
  - Confidence % from FinBERT
  - Impact badge: **HIGH / MEDIUM / LOW**
- [ ] `NewsReferences` full list: all articles considered, collapsible, sorted by impact
- [ ] Filter bar on references: show only Bullish / only Bearish / All

### Phase 4 — Polish + Deploy (Week 4)
- [ ] Add watchlist: save multiple tickers, see all verdicts on one page
- [ ] Email/push alert when a WAIT flips to BUY
- [ ] Migrate DB to PostgreSQL
- [ ] Dockerize (docker-compose for backend + frontend)
- [ ] Deploy to Railway or Render (free tier friendly)

---

## Key Dependencies

```txt
# backend/requirements.txt
fastapi
uvicorn
yfinance
pandas
pandas-ta
transformers
torch          # for FinBERT (can use CPU-only build)
feedparser     # parse RSS feeds (Yahoo Finance, Reuters, Seeking Alpha, Google News)
newsapi-python # NewsAPI client for Reuters / AP wire coverage
sqlalchemy
apscheduler
httpx
```

---

## Risks & Mitigations

| Risk | Mitigation |
|---|---|
| FinBERT is slow on CPU | Cache sentiment results per ticker per hour; only re-run when new articles appear |
| yfinance rate limits | Add exponential backoff; cache price data locally in SQLite |
| Signals are not financial advice | Prominent disclaimer in UI; this is a learning/research tool |
| Market conditions change faster than daily data | Note in UI that signals are best for swing trading (days–weeks), not intraday |

---

## What "Done" Looks Like

A user opens the app, types `SPY`, and sees:

```
⏳ WAIT  —  54% confidence

Technical:   Neutral (RSI 58, price above 200SMA, MACD flat)
Sentiment:   Slightly Negative (6 bearish headlines, 3 positive)
Macro:       Caution (VIX at 22, rising 10Y yield)

Suggested action: Monitor for RSI to dip below 45 or MACD crossover
                  before entering a position.

─────────────────────────────────────────────────────
KEY DRIVERS  (news that shaped this verdict)
─────────────────────────────────────────────────────
[HIGH]  🔴 BEARISH  91% confidence
        Reuters · 2 hours ago
        "Fed signals more rate hikes, S&P futures drop"
        → reuters.com/markets/...

[HIGH]  🔴 BEARISH  87% confidence
        AP News · 5 hours ago
        "Inflation data comes in hotter than expected"
        → apnews.com/...

[MED]   🟢 BULLISH  78% confidence
        Seeking Alpha · 8 hours ago
        "S&P 500 holds key support; analysts eye Q3 recovery"
        → seekingalpha.com/...

[MED]   🔴 BEARISH  74% confidence
        Yahoo Finance · 12 hours ago
        "Consumer confidence index drops to 6-month low"
        → finance.yahoo.com/...

[LOW]   🟢 BULLISH  65% confidence
        Google News · 1 day ago
        "Tech sector earnings beat estimates across the board"
        → ...

─────────────────────────────────────────────────────
ALL REFERENCES  [Show 15 more ▼]  [Filter: All | Bullish | Bearish]
─────────────────────────────────────────────────────
```

---

*Draft created: 2026-05-15*

---

## Related notes
- 🏠 [[Trade Advisor — Home]] — project map
- ⚡ [[inefficient-part]] — pipeline bottleneck analysis (all fixed)
- 🇹🇭 [[v2_plan]] — V2: Thai market support
- 📊 [[v3_plan]] — V3: daily rankings + analyst intelligence

## Implemented by
- Engine: [[engine.py]] · [[technical.py]] · [[sentiment.py]] · [[macro.py]]
- API + data: [[main.py]] · [[fetcher.py]] · [[news.py]] · CLI [[run.py]]
- Full file index → [[Codebase Map]]
