---
aliases:
  - V3 Plan
  - Daily Rankings
  - Analyst Intelligence
tags:
  - project/trade-advisor
  - doc/roadmap
  - feature/rankings
  - feature/analyst
version: v3
status: complete
created: 2026-05-25
---

> [!success] Status — V3 shipped
> Daily rankings leaderboard + analyst intelligence panel are live. Builds on [[v2_plan|V2]].

# Trade Advisor V3 — Daily Rankings + Analyst Intelligence Plan

*Created: 2026-05-25*

---

## What V3 Adds

V2 gave us Thai market support. V3 shifts the app from a single-ticker lookup tool into a **market intelligence dashboard** with two new pillars:

1. **Daily Stock Rankings** — a live leaderboard of the top-scoring stocks in the US universe and the SET universe, updated daily, ranked by composite signal score.
2. **Analyst Intelligence Panel** — for each stock: analyst consensus rating (Buy/Hold/Sell), price target range, upside % to target, and forward growth estimates — styled after the Innovestx analyst sentiment view.

The signal engine (technical / sentiment / macro) is unchanged. Rankings are powered by it. Analyst data comes from a new data layer built on top of yfinance and, for Thai stocks, Settrade analyst pages.

---

## Feature 1 — Daily Stock Rankings

### What it looks like

```
┌─────────────────────────────────────────────────────────────┐
│  📊 Daily Rankings          [🇺🇸 US] [🇹🇭 Thai SET]        │
│  Updated 2026-05-25 11:00 UTC                               │
├────┬──────────┬─────────────────┬────────┬───────┬─────────┤
│ #  │ Ticker   │ Name            │ Signal │ Score │ Change  │
├────┼──────────┼─────────────────┼────────┼───────┼─────────┤
│  1 │ NVDA     │ NVIDIA Corp     │ BUY    │  81%  │  ▲ +3   │
│  2 │ AAPL     │ Apple Inc       │ BUY    │  78%  │  ─  0   │
│  3 │ MSFT     │ Microsoft Corp  │ BUY    │  75%  │  ▼ −2   │
│ .. │ ...      │ ...             │ ...    │  ...  │  ...    │
│ 48 │ DIS      │ Walt Disney     │ SELL   │  34%  │  ▼ −5   │
└────┴──────────┴─────────────────┴────────┴───────┴─────────┘
```

Clicking any row opens the full analysis for that ticker.

### Stock Universes

**US Universe (~50 tickers)** — defined in `backend/data/universe.py`:
```python
US_UNIVERSE = [
    # Mega-cap tech
    "AAPL", "MSFT", "NVDA", "AMZN", "GOOGL", "META", "TSLA", "AVGO",
    # Financials
    "JPM", "BAC", "GS", "V", "MA",
    # Healthcare
    "LLY", "UNH", "JNJ", "ABBV", "MRK", "PFE",
    # Consumer
    "WMT", "COST", "HD", "MCD", "KO", "PEP", "PG",
    # Energy
    "XOM", "CVX",
    # Industrial / other
    "CAT", "GE", "IBM", "ORCL", "CRM", "ADBE", "QCOM", "AMD",
    # ETFs (broad market proxies)
    "SPY", "QQQ", "IWM",
    # Crypto
    "BTC-USD", "ETH-USD",
]
```

**Thai Universe** — reuse `SET50` from `backend/data/set_tickers.py` (already 50 tickers).

### How Rankings are Computed

1. A daily scheduler job (runs at 11:00 UTC — after SET's afternoon session closes at 10:00 UTC and before US pre-market opens at ~13:30 UTC) calls `engine.run()` for every ticker in the universe. Both markets have complete session data at this time.
2. Results are saved to a new `daily_rankings` DB table with `rank`, `composite_score`, `verdict`, `analyzed_at`.
3. Rank = position sorted by `composite_score DESC` within each market.
4. A `rank_change` field tracks movement vs. the previous day's ranking. Computed as follows: before inserting today's rows, load `SELECT ticker, rank FROM daily_rankings WHERE market=? AND date(analyzed_at) = date('now', '-1 day')` into a dict; then for each ticker `rank_change = yesterday_rank - today_rank` (positive = rose, negative = fell). Rows older than 30 days are pruned in the same transaction.
5. Rankings are cached for the day — no re-computation until the next scheduled run. A `?force=true` param allows manual refresh.

### New DB Table

```sql
CREATE TABLE daily_rankings (
    id           INTEGER PRIMARY KEY,
    ticker       TEXT NOT NULL,
    market       TEXT NOT NULL,        -- "US" | "TH"
    rank         INTEGER NOT NULL,
    composite_score REAL NOT NULL,
    verdict      TEXT NOT NULL,
    rank_change  INTEGER DEFAULT 0,    -- +3 means rose 3 places today
    analyzed_at  DATETIME DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_rankings_market_date ON daily_rankings(market, analyzed_at);
```

---

## Feature 2 — Analyst Intelligence Panel

### Confirmed live data (yfinance, verified 2026-06-22)

Both US and Thai SET tickers return full analyst data — no new dependencies needed.

**AAPL:**
```
recommendationKey:        buy          numberOfAnalystOpinions: 42
recommendationMean:       1.98         averageAnalystRating:    2.0 - Buy
targetMeanPrice:          314.42       targetMedianPrice:       312.50
targetHighPrice:          400.00       targetLowPrice:          215.00
currentPrice:             298.01       upside (derived):        +5.5%
forwardPE:                31.0         forwardEps:              9.60
earningsGrowth:           +21.8%       revenueGrowth:           +16.6%
```

**PTT.BK (Thai SET):**
```
recommendationKey:        strong_buy   numberOfAnalystOpinions: 19
recommendationMean:       1.47         averageAnalystRating:    1.5 - Strong Buy
targetMeanPrice:          39.52        currentPrice:            35.25
upside (derived):         +12.1%       targetHighPrice:         45.00
```

### What it looks like (per stock, below the VerdictCard)

```
┌─ ANALYST CONSENSUS ─────────────────────────────────────────┐
│                                                              │
│  ●●●●○  BUY   (2.1 / 5.0)          from 42 analysts        │
│                                                              │
│  12-month Price Target                                       │
│  Mean:  $195.00   ▲ +12.4% upside from $173.50             │
│  Range: $148.00 ── $240.00                                   │
│                                                              │
│  Strong Buy  ████████  18                                    │
│  Buy         ██████    14                                    │
│  Hold        ████      8                                     │
│  Underperform █        1                                     │
│  Sell                  1                                     │
│                                                              │
├─ GROWTH ESTIMATES ──────────────────────────────────────────┤
│  EPS Growth (TTM)          +24.3%  ▲                        │
│  Revenue Growth (TTM)      +12.1%  ▲                        │
│  Forward P/E               28.4×                            │
│  Forward EPS              $6.85                             │
└──────────────────────────────────────────────────────────────┘
```

### Consensus badge colors

| `recommendationKey` | Label       | Color   |
|---------------------|-------------|---------|
| `strong_buy`        | STRONG BUY  | emerald |
| `buy`               | BUY         | green   |
| `hold`              | HOLD        | amber   |
| `underperform`      | UNDERPERFORM| orange  |
| `sell`              | STRONG SELL | red     |

### Data Sources

**Primary: yfinance `.info`** (free, no API key, works for US and major Thai stocks):

| yfinance field | Used for |
|---|---|
| `recommendationKey` | Consensus label: `strong_buy / buy / hold / underperform / sell` |
| `recommendationMean` | Numeric consensus: 1.0 (Strong Buy) → 5.0 (Strong Sell) |
| `numberOfAnalystOpinions` | "from N analysts" |
| `targetMeanPrice` | Mean 12-month price target |
| `targetHighPrice` | High target |
| `targetLowPrice` | Low target |
| `targetMedianPrice` | Median target |
| `earningsGrowth` | TTM earnings growth % |
| `revenueGrowth` | TTM revenue growth % |
| `earningsQuarterlyGrowth` | YoY quarterly EPS growth |
| `forwardEps` | Forward EPS estimate |
| `forwardPE` | Forward P/E ratio |

**Upside % calculation:**
```python
upside_pct = (target_mean - current_price) / current_price * 100
```

**Backend endpoint — `GET /analyst/{ticker}`** (add to `backend/main.py`):

> **Important:** do NOT call `get_info()` here. The existing `get_info()` in `fetcher.py` strips all yfinance fields down to just `name / sector / currency / current_price` — every analyst `info.get(...)` on its output returns `None`. Use the dedicated `get_analyst_info()` function (see Phase V3-1) which keeps the full raw yfinance dict.

```python
@app.get("/analyst/{ticker}")
async def get_analyst(ticker: str):
    from backend.data.set_tickers import normalize_ticker
    from backend.data.fetcher import get_analyst_info
    ticker_input = ticker.upper().strip()
    resolved, market = normalize_ticker(ticker_input)
    info = await asyncio.to_thread(get_analyst_info, resolved)
    rkey   = info.get("recommendation_key")
    mean   = info.get("recommendation_mean")
    curr   = info.get("current_price")
    t_mean = info.get("target_mean")
    upside = round((t_mean - curr) / curr * 100, 1) if t_mean and curr else None
    return {
        "ticker":               resolved,
        "recommendation_key":   rkey,
        "recommendation_mean":  mean,
        "analyst_count":        info.get("analyst_count"),
        "average_rating_label": info.get("average_rating_label"),
        "target_mean":          t_mean,
        "target_median":        info.get("target_median"),
        "target_high":          info.get("target_high"),
        "target_low":           info.get("target_low"),
        "current_price":        curr,
        "upside_pct":           upside,
        "forward_pe":           info.get("forward_pe"),
        "forward_eps":          info.get("forward_eps"),
        "earnings_growth":      info.get("earnings_growth"),
        "revenue_growth":       info.get("revenue_growth"),
    }
```

**Thai stocks fallback:** yfinance coverage for SET analyst consensus is partial (~30 of 50 SET50 stocks have target data). For uncovered stocks, show "Analyst data unavailable" rather than empty fields.

**Future enhancement (V3.1):** Scrape Settrade analyst page (`settrade.com/th/equities/quote/{TICKER}/analyst`) for Thai broker consensus — uses the same BeautifulSoup infrastructure from V2.

### Analyst data in `AnalysisResult`

New `AnalystData` dataclass added to `engine.py`:
```python
@dataclass
class AnalystData:
    recommendation: str        # "strong_buy" | "buy" | "hold" | "underperform" | "sell" | "none"
    recommendation_mean: float  # 1.0–5.0; 0 if unavailable
    analyst_count: int
    target_mean: float | None
    target_median: float | None
    target_high: float | None
    target_low: float | None
    upside_pct: float | None   # (target_mean - current_price) / current_price * 100
    eps_growth: float | None   # TTM
    revenue_growth: float | None  # TTM
    forward_pe: float | None
    forward_eps: float | None
```

`AnalysisResult` gains a new field: `analyst: AnalystData`.

---

### Edge cases

| Case | Behaviour |
|---|---|
| No analyst coverage (small-cap) | Panel hidden — only render when `analyst_count > 0` |
| Thai SET ticker | Works — confirmed via PTT.BK (19 analysts); data structure identical to US |
| `upside_pct` negative | Show as red downside (e.g. `−3.2% ↓`) |
| Very wide target range | Range bar clamps so current price marker stays visible |
| `recommendationMean` absent | Default to `"none"`; hide panel rather than showing empty state |

---

## Architecture Changes

```
backend/
├── data/
│   ├── universe.py          NEW — US_UNIVERSE list, TH_UNIVERSE (= SET50)
│   ├── analyst.py           NEW — fetch_analyst_data(ticker, info) → AnalystData
│   └── fetcher.py           — add get_analyst_info(ticker) → dict (separate from get_info; keeps full yfinance fields)
├── analyzer/
│   └── engine.py            — add AnalystData to AnalysisResult; fetch analyst in parallel
├── db/
│   └── models.py            — add DailyRanking model
│   └── database.py          — add init for new table
├── ranking.py               NEW — run_universe_rankings(market) logic
├── scheduler.py             — add daily 11:00 UTC ranking job using CronTrigger(hour=11)
└── main.py                  — add /rankings, /rankings/{ticker} endpoints

frontend/src/
├── components/
│   ├── AnalystPanel.jsx     NEW — consensus rating, targets, growth estimates
│   ├── RankingsPage.jsx     NEW — leaderboard table with US/TH toggle
│   └── RankBadge.jsx        NEW — small "#3 ▲+2" rank chip for VerdictCard
├── App.jsx                  — add Rankings tab in header nav
└── api.js                   — add getRankings(), getAnalyst() calls
```

### New API endpoints

| Method | Path | Description |
|---|---|---|
| GET | `/rankings` | Latest rankings for all markets — `?market=US\|TH&limit=50` |
| GET | `/rankings/{ticker}` | Rank history for a specific ticker |
| GET | `/analyst/{ticker}` | Analyst consensus + targets + growth estimates |

`/analyze/{ticker}` response gains an `analyst` object:
```json
{
  "analyst": {
    "recommendation": "buy",
    "recommendation_mean": 2.1,
    "analyst_count": 42,
    "target_mean": 195.00,
    "target_high": 240.00,
    "target_low": 148.00,
    "upside_pct": 12.4,
    "eps_growth": 0.243,
    "revenue_growth": 0.121,
    "forward_pe": 28.4,
    "forward_eps": 6.85
  }
}
```

---

## Development Phases

### Phase V3-1 — Data Layer
- [ ] Create `backend/data/universe.py` — US_UNIVERSE list (~50 tickers)
- [ ] Add `get_analyst_info(ticker) -> dict` to `backend/data/fetcher.py` — calls `yf.Ticker(ticker).info` and returns analyst fields with snake_case keys (`recommendation_key`, `recommendation_mean`, `analyst_count`, `target_mean`, `target_median`, `target_high`, `target_low`, `current_price`, `average_rating_label`, `forward_pe`, `forward_eps`, `earnings_growth`, `revenue_growth`). Do NOT extend `get_info()` — that function is on the engine's hot path and must stay lean (4 fields only).
- [ ] Create `backend/data/analyst.py` — `fetch_analyst_data(ticker) -> AnalystData` calls `get_analyst_info()` and constructs the dataclass; returns a zeroed/none `AnalystData` with `recommendation="none"` on any failure
- [ ] Test: `fetch_analyst_data("AAPL")` and `fetch_analyst_data("KBANK.BK")` return expected shape with non-None `target_mean`

### Phase V3-2 — Rankings Backend
- [ ] Add `DailyRanking` model to `backend/db/models.py`
- [ ] Create `backend/ranking.py` — `run_universe_rankings(market)`:
  - Pre-load FinBERT **before** spawning workers: call `from backend.analyzer.sentiment import _load_finbert; _load_finbert()` once on the main thread. This prevents a race condition where 10 workers simultaneously trigger the lazy model load, all seeing `_finbert_loaded=False` and loading the model in parallel (the module-level globals have no thread lock).
  - Then use `ThreadPoolExecutor(max_workers=10)` to run `engine.run()` for all tickers.
  - Compute `rank_change`: before inserting today's rows, query yesterday's `(ticker → rank)` dict; `rank_change = yesterday_rank - today_rank`. Prune rows older than 30 days in the same transaction.
- [ ] Update `backend/scheduler.py` — add daily 11:00 UTC ranking job using `CronTrigger` (not `IntervalTrigger`): `from apscheduler.triggers.cron import CronTrigger; _scheduler.add_job(run_rankings_job, CronTrigger(hour=11, timezone="UTC"), id="daily_rankings", replace_existing=True)`
- [ ] Update `backend/main.py` — `GET /rankings?market=US|TH`, `GET /rankings/{ticker}`
- [ ] Test: `ranking.run_universe_rankings("US")` populates DB with 50 rows, `rank_change` is non-zero on the second run

### Phase V3-3 — Analyst Data in Engine
- [ ] Add `AnalystData` dataclass to `backend/analyzer/engine.py`
- [ ] Fetch analyst data in parallel inside `engine.run()` (already has a ThreadPoolExecutor)
- [ ] Add `analyst` field to `AnalysisResult` and `_result_to_dict` in `main.py`
- [ ] Add `GET /analyst/{ticker}` endpoint
- [ ] Test: `engine.run("AAPL").analyst.upside_pct` returns a reasonable %

### Phase V3-4 — Rankings Frontend
- [ ] Create `RankingsPage.jsx` — leaderboard table, US/TH toggle, rank change arrows
- [ ] Create `RankBadge.jsx` — small chip showing current rank + day change
- [ ] Update `App.jsx` — "Rankings" tab in header nav, renders `RankingsPage`
- [ ] Update `api.js` — add `getRankings(market, limit)` call
- [ ] Test: Rankings page loads and clicking a row opens full analysis

### Phase V3-5 — Analyst Panel Frontend
- [ ] Create `AnalystPanel.jsx` — consensus bar, price target range, growth table
- [ ] Update `App.jsx` — render `AnalystPanel` below `VerdictCard` when analyst data present
- [ ] Update `VerdictCard.jsx` — add `RankBadge` chip if ticker is in universe
- [ ] Update `api.js` — `getAnalyst(ticker)` for standalone analyst endpoint
- [ ] Test: AAPL shows full analyst panel; uncovered Thai stock shows graceful "N/A"

### Phase V3-6 — Polish + Deploy
- [ ] Handle stale rankings gracefully (show "last updated X hours ago" if scheduler missed)
- [ ] Add loading skeleton for RankingsPage
- [ ] Update `CLAUDE.md` with V3 architecture
- [ ] Deploy to Railway, verify rankings populate on first daily job run
- [ ] Smoke test: US ranking shows 50 tickers, TH shows 50 tickers, analyst panel shows for AAPL and PTT

---

## New Dependencies

No new Python packages required — all analyst data comes from yfinance (already installed).
No new JS packages required — recharts and tailwind already handle the UI needs.

---

## Risks & Mitigations

| Risk | Mitigation |
|---|---|
| Running 100 tickers daily is slow (50 US + 50 TH × ~7s each = ~350s sequential) | Use the ThreadPoolExecutor from Problem 4 fix — parallelize with max_workers=10; wall time drops to ~35s |
| FinBERT cold-start race condition under 10-way parallelism — `sentiment.py` globals have no thread lock; 10 workers simultaneously see `_finbert_loaded=False` and all call `from_pretrained()` | Call `_load_finbert()` once on the main thread before spawning the ThreadPoolExecutor in `run_universe_rankings()` so the model is warm before any worker touches it |
| yfinance rate-limits during bulk ranking run | Add 0.2s jitter between batches; graceful partial results (rank what succeeded) |
| Thai stocks have sparse analyst coverage on yfinance | Show "Analyst data unavailable" chip; plan Settrade scrape as V3.1 |
| `recommendationMean` absent for small-cap stocks | Default to `"none"` recommendation; hide analyst panel rather than showing empty state |
| Daily job runs during SET mid-session — 06:00 UTC falls in SET's lunch break (between sessions 03:00–05:30 and 07:30–10:00 UTC), giving incomplete Thai data | Schedule at 11:00 UTC — after SET's afternoon session closes (10:00 UTC) and before US pre-market opens (~13:30 UTC); both markets have complete session data |
| Rankings DB grows unboundedly | Keep only the latest 30 days of ranking rows; prune on each run inside `run_universe_rankings()` |

---

## What "Done" Looks Like for V3

### Rankings page (US tab)
```
#1  NVDA   NVIDIA     BUY   81%   ▲ +3 today
#2  AAPL   Apple      BUY   78%   ─
#3  META   Meta       BUY   75%   ▲ +1
...
#48 DIS    Disney     SELL  34%   ▼ −4
```

### Rankings page (Thai SET tab)
```
#1  GULF   Gulf Energy   BUY   79%   ▲ +2
#2  ADVANC AIS           BUY   76%   ─
#3  DELTA  Delta Elec    BUY   72%   ▼ −1
...
```

### Analyst panel for AAPL
```
Analyst Consensus   ●●●●○  BUY  (2.1/5.0)  from 42 analysts
12-month target     $195.00  ▲ +12.4% upside
Range               $148 ──────────────── $240
                              ↑ mean
EPS Growth (TTM)    +24.3%
Revenue Growth      +12.1%
Forward P/E         28.4×
```

### Analyst panel for KBANK.BK
```
Analyst Consensus   ●●●○○  HOLD  (3.2/5.0)  from 18 analysts
12-month target     ฿185.00  ▲ +9.8% upside
Range               ฿155 ──────────── ฿215
EPS Growth (TTM)    +8.4%
Revenue Growth      +6.2%
Forward P/E         9.1×
```

---

## Future (V4 ideas, not in scope for V3)
- Portfolio tracker: user inputs holdings, app shows aggregate signal health
- Screener: filter universe by verdict + analyst rating + upside % threshold
- Price alerts: notify when a ranked stock crosses into BUY territory
- WangchanBERTa (Thai BERT) to replace translation pipeline from V2
- SGX / HKEx market support (same pattern as V2 Thai extension)

---

## Related notes
- 🏠 [[Trade Advisor — Home]] — project map
- 🇹🇭 [[v2_plan]] — V2 (Thai support, prerequisite)
- 🗺️ [[PLAN]] — V1 roadmap (the base engine)
- ⚡ [[inefficient-part]] — performance work that keeps rankings fast

## Implemented by
- [[universe.py]] · [[analyst.py]] · [[ranking.py]] · [[models.py]]
- Frontend: [[RankingsPage.jsx]] · [[AnalystPanel.jsx]] · [[RankBadge.jsx]]
- Full file index → [[Codebase Map]]
