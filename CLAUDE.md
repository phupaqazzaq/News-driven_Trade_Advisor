# Trade Advisor — CLAUDE.md

## What this project is
A Python app that advises when to trade/invest in a given asset (stocks, ETFs, crypto).
Enter a ticker → get a **BUY / WAIT / SELL** verdict with a confidence score, indicator breakdown,
and a cited news reference panel showing every article that influenced the decision.

## How to run

```bash
# CLI (Phase 1 — fully working)
cd "$HOME/Documents/Obsidian Vault/idwbp"
python3 run.py SPY          # any ticker works: AAPL, BTC-USD, QQQ, etc.

# API server (Phase 2)
cd "$HOME/Documents/Obsidian Vault/idwbp"
python3 -m uvicorn backend.main:app --port 8000 --reload
```

## Python environment
- Uses the system `python3` at `/opt/anaconda3/bin/python3` (Python 3.12)
- Do NOT use `python` or `pip` — always use `python3` and `pip install` via the anaconda python
- All core deps are already installed: `yfinance`, `pandas`, `rich`, `feedparser`, `vaderSentiment`
- `transformers` (5.5.4) and `torch` are also installed **in this local anaconda env**, so
  FinBERT is active by default *here* — but they're commented out in `requirements.txt`, so
  containerised builds fall back to VADER. See the ⚠️ note under "Sentiment model".

## Project structure

```
idwbp/
├── CLAUDE.md               ← you are here
├── PLAN.md                 ← original V1 roadmap (4 phases, all done)
├── inefficient-part.md     ← pipeline bottleneck analysis (all 4 fixes implemented)
├── plan/
│   ├── v2_plan.md          ← Thai market support plan (6 phases, all done)
│   └── v3_plan.md          ← Daily rankings + analyst intelligence plan (6 phases, all done)
├── run.py                  ← CLI entry point; also handles all rich terminal display
├── requirements.txt
└── backend/
    ├── data/
    │   ├── fetcher.py          ← yfinance wrappers: get_ohlcv(), get_info(), get_analyst_info(), get_yahoo_news()
    │   ├── news.py             ← fetch_all(ticker, market) + fetch_market_news() for landing page
    │   ├── analyst.py          ← AnalystData dataclass + fetch_analyst_data(ticker)
    │   ├── universe.py         ← US_UNIVERSE (41 tickers) for daily rankings
    │   ├── set_tickers.py      ← SET50 list, detect_market(), normalize_ticker()
    │   └── thai_news/
    │       ├── settrade.py     ← Settrade RSS + scrape fallback
    │       ├── set_official.py ← SET.or.th RSS
    │       └── thai_media.py   ← Kaohoon, Bangkok Post, Thansettakij, Bangkokbiznews RSS
    ├── analyzer/
    │   ├── technical.py        ← 7 indicators → (score 0-1, list[IndicatorVote])
    │   ├── sentiment.py        ← FinBERT/VADER + Thai translation via deep_translator
    │   ├── macro.py            ← US (VIX/10Y/SPY) or Thai (SETV/TH10Y/SETI) branch
    │   └── engine.py           ← combines all → AnalysisResult (now includes AnalystData); call engine.run(ticker)
    ├── db/
    │   ├── models.py           ← Signal, WatchlistItem, DailyRanking ORM models
    │   └── database.py         ← SQLite/PostgreSQL engine, SessionLocal, init_db()
    └── ranking.py              ← run_universe_rankings(market): bulk engine run + rank + persist
```

## Obsidian knowledge base (this folder is a vault subfolder)
`idwbp/` lives inside an Obsidian vault (`~/Documents/Obsidian Vault`). The user maintains it as a
**fully interlinked graph with zero orphan files** — every source file, doc, and plan is reachable
from a hub note. Root-level MOC ("mother node") notes, each grouping a category:

| Note | Groups |
|---|---|
| `Trade Advisor — Home.md` | Top-level hub: overview, mermaid diagrams, Dataview status board |
| `Roadmap.md` | `PLAN.md`, `plan/v2_plan.md`, `plan/v3_plan.md`, `inefficient-part.md` |
| `Codebase Map.md` | Top-level code map, branches into the 5 hubs below |
| `Backend.md` | All Python files (`run.py`, `backend/**`) |
| `Frontend.md` | All React files (`frontend/src/**`) |
| `Assets & Design.md` | Images (`bg.jpg`, icons) + styles — embeds so they render inline |
| `Deploy.md` | `Dockerfile`, `docker-compose.yml`, `railway.toml`, `start.sh` |
| `Docs.md` | `CLAUDE.md`, both `README.md`s, `scrutinize/SKILL.md` |

**When adding a new file to this project, link it into the relevant hub note above** (`[[wikilink]]`)
so it doesn't become an orphan. `.obsidian/app.json` has `showUnsupportedFiles: true` (so `.py`/`.jsx`
register as graph nodes) and `userIgnoreFilters` (regex form) excluding `node_modules/`, `dist/`,
`__pycache__`, `__init__.py`, `package-lock.json`, `signals.db` — these are noise, not linked anywhere.
Config changes to `.obsidian/` need the user to run **"Reload app without saving"** (Cmd+P) since
Obsidian is usually open and won't re-read settings on its own.

`README.md` and `frontend/README.md` are real project docs now (not the default Vite/git boilerplate)
— keep them in sync with this file rather than reverting to generic template text.

## Signal engine weights
| Pillar | Weight | File |
|---|---|---|
| Technical analysis | 60% | `analyzer/technical.py` |
| News sentiment | 25% | `analyzer/sentiment.py` |
| Macro context | 15% | `analyzer/macro.py` |

Verdict thresholds: `>= 0.62` → BUY, `>= 0.42` → WAIT, `< 0.42` → SELL/AVOID

## News sources (fetch_all in news.py)

**US tickers:** fetched in parallel via `ThreadPoolExecutor`
1. Yahoo Finance RSS + yfinance news API
2. Google News RSS (ticker + "stock market" search)
3. Seeking Alpha RSS

**Thai tickers (market == "TH"):** fetched in parallel
1. Settrade — RSS first, Next.js scrape fallback
2. SET Official — SET.or.th announcements RSS
3. Thai media — Kaohoon, Bangkok Post, Thansettakij, Bangkokbiznews RSS
4. Google News (ticker + "Thailand stock") for English context

Each article gets: `sentiment`, `confidence`, `impact_weight` (HIGH/MEDIUM/LOW), `hours_ago`, `url`, `lang` ("en" or "th").
Thai (`lang="th"`) headlines are translated to English via `deep_translator` before FinBERT scoring.

Impact weight logic: HIGH = under 6h old AND confidence > 80%; MEDIUM = under 24h AND > 65%; else LOW.

## Sentiment model
- Primary: **FinBERT** (`ProsusAI/finbert`) — finance-tuned BERT, labels: bullish/bearish/neutral
- Fallback: **VADER** (automatic if transformers/torch not available)
- Pre-loaded at server startup in `main.py`'s `lifespan` (V4). Falls back silently to VADER if
  transformers/torch aren't installed — `_load_finbert()` swallows the ImportError.
- Check which is active: `from backend.analyzer.sentiment import using_finbert`

> [!warning] ⚠️ FinBERT runs locally but **has never run in a deployed build** (found 2026-07-21)
> `torch` and `transformers` are **commented out in `requirements.txt`**, so the Docker image
> doesn't contain them and every containerised deploy has silently used VADER. Locally they're
> installed in the anaconda python, so `using_finbert` is True on your machine — which is why
> the gap went unnoticed.
>
> To actually ship FinBERT: uncomment those two lines in `requirements.txt` and deploy somewhere
> with enough RAM (~1.5 GB+ for torch + the ~400 MB model). See "Hosting status" below —
> Hugging Face Spaces' free tier is the option that fits. Expect a much larger image and a
> slower cold start; the startup preload makes that cost visible up front instead of on the
> first user request.

## Key data types

```python
# engine.py
@dataclass
class AnalysisResult:
    ticker: str           # resolved ticker (e.g. ADVANC.BK)
    ticker_input: str     # what the user typed (e.g. ADVANC)
    market: str           # "US" | "TH"
    info, verdict, verdict_color, composite_score, confidence_pct,
    tech_score, tech_votes, sentiment_score, articles, macro, suggested_action,
    analyst: AnalystData  # added V3

# data/analyst.py
@dataclass
class AnalystData:
    recommendation: str        # "strong_buy"|"buy"|"hold"|"underperform"|"sell"|"none"
    recommendation_mean: float # 1.0–5.0; 0 if unavailable
    analyst_count: int
    target_mean, target_median, target_high, target_low: float | None
    upside_pct: float | None   # (target_mean - current_price) / current_price * 100
    eps_growth, revenue_growth, forward_pe, forward_eps: float | None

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

# db/models.py
class DailyRanking:   # added V3
    ticker, market, rank, composite_score, verdict, rank_change, analyzed_at
```

## What's built vs what's next

### V1 — Complete ✅
- **Phase 1 ✅** — Full CLI: data fetching, 7 technical indicators, multi-source news, FinBERT sentiment, macro analysis, rich terminal output with cited references table
- **Phase 2 ✅** — FastAPI backend (`backend/main.py`), SQLite DB (`backend/db/`), APScheduler hourly refresh (`backend/scheduler.py`)
- **Phase 3 ✅** — React + TailwindCSS frontend (`frontend/`): VerdictCard, PriceChart (Recharts), IndicatorPanel, KeyDrivers, NewsReferences (filterable), WatchlistPanel drawer
- **Phase 4 ✅** — Email alerts on verdict change, PostgreSQL support, Dockerfile (multi-stage), docker-compose, Railway deploy config

### Efficiency fixes — Complete ✅
All 4 bottlenecks from `inefficient-part.md` parallelised with `ThreadPoolExecutor`:
1. News sources fetched in parallel (~6s → ~2s)
2. FinBERT batched across all headlines in one forward pass (~10s → ~1-2s)
3. Engine steps (`get_info`, `get_ohlcv`, `fetch_all`, `macro`) run concurrently (~20-30s → ~5-7s)
4. Watchlist scheduler refreshes all tickers in parallel (W×25s → ~25s flat)

### V2 — Thai market (SET) support — Complete ✅
Full details in `v2_plan.md`. What was built:
- `set_tickers.py` — SET50 list, `detect_market()`, `normalize_ticker()` (auto-appends `.BK`)
- `thai_news/` — Settrade, SET Official, Kaohoon/BangkokPost/Thansettakij fetchers
- Thai headline translation via `deep_translator` before FinBERT scoring
- Thai macro branch: SETV + Thai 10Y yield + SETI index trend
- `AnalysisResult` gains `market` and `ticker_input` fields
- API exposes `market`, `exchange`, `currency`, `ticker_resolved` in `/analyze` response
- New `GET /markets` endpoint
- Frontend: 🇹🇭 Thai SET / 🇺🇸 US tabs in TickerSearch, MarketBadge chip on VerdictCard, ฿ for THB

### Frontend UX/UI refinements — Complete ✅ (2026-06-22)
Targeted polish pass across all components:
- `index.css` — added `animate-fade-in`, `animate-fade`, `animate-slide-in-right` keyframes; `animate-fade-in` was referenced but never defined (bug fix)
- `App.jsx` — rotating loading step messages (6 stages, 3.5s each) instead of static text; passes `currency` prop to PriceChart
- `VerdictCard.jsx` — verdict is now a prominent pill badge (colored border + background); score bars thickened `h-1.5 → h-2`; confidence number bolder
- `IndicatorPanel.jsx` — bull/neutral/bear distribution bar added at top; each indicator row shows raw numerical value (e.g. RSI: 68.24) in monospace column
- `PriceChart.jsx` — fixed hardcoded `$` prefix; Thai tickers now show `฿` on Y-axis and tooltip; accepts `currency` prop
- `WatchlistPanel.jsx` — drawer slides in from right instead of snapping open

### V3 — Daily rankings + analyst intelligence — Complete ✅ (2026-06-22)
Full plan in `v3_plan.md`. What was built:
- `backend/data/universe.py` — US_UNIVERSE 41-ticker list
- `backend/data/analyst.py` — `AnalystData` dataclass + `fetch_analyst_data(ticker)`
- `backend/data/fetcher.py` — `get_analyst_info(ticker)` separate from `get_info()` (keeps engine hot path lean)
- `backend/db/models.py` — `DailyRanking` model (`daily_rankings` table)
- `backend/analyzer/engine.py` — analyst fetched as 5th parallel task; `AnalysisResult` gains `analyst` field
- `backend/ranking.py` — `run_universe_rankings(market)`: pre-loads FinBERT before 10-worker ThreadPoolExecutor (avoids cold-start race), computes `rank_change` vs previous run, prunes rows >30 days
- `backend/scheduler.py` — daily ranking job at **11:00 UTC** via `CronTrigger` (after SET closes, before US opens)
- `backend/main.py` — `GET /rankings`, `GET /rankings/{ticker}`, `POST /rankings/run`, `GET /analyst/{ticker}`
- Frontend: `RankingsPage.jsx` (leaderboard with US/TH tabs, ⟳ Run now button, skeleton loading), `AnalystPanel.jsx` (consensus dots, price target range bar, growth estimates), `RankBadge.jsx` (#N ▲+2 chip on VerdictCard)
- ETFs and crypto show "no analyst data" chip (uses yfinance `quoteType` field); uncovered small-caps hide panel silently

### Landing page market news feed — Complete ✅ (2026-06-22)
- `backend/data/news.py` — `fetch_market_news()`: 5 Google News topic queries in parallel (economy, geopolitics, Fed/rates, earnings/GDP, energy/commodities), deduped, top 40 articles
- `backend/main.py` — `GET /news/market`: scores articles with FinBERT, cached 10 min server-side
- `frontend/src/components/MarketNewsFeed.jsx` — landing page replaces static empty state; shows time-based greeting ("Good morning 👋"), market mood bar, 3-column grid of up to 18 news cards with sentiment dots, HIGH/MEDIUM impact badges, source, and time ago

### Neutral indicator color — Updated ✅ (2026-06-22)
`IndicatorPanel.jsx` — neutral dot, label, header count, and distribution bar segment changed from slate to **amber** (yellow-orange) to distinguish from no-signal grey.

### UI/UX Pro Max redesign — Complete ✅ (2026-06-26) — ⚠️ SUPERSEDED BY THE VAPORWAVE THEME
> **Read this before copying any color or CSS-class name out of this section.**
> The current branch (`fable_vaporwave`) replaced this OLED skin. The layout/breakpoint work
> below still holds, but **the colors and glow utility names in this section no longer exist.**
> `.glow-green` / `.glow-amber` are gone — the real classes are `.glow-mint` / `.glow-cyan` /
> `.glow-red` / `.glow-pink` / `.glow-purple`. Source of truth is `frontend/src/index.css` and
> `frontend/src/verdictStyles.js`, not this file. (Copying stale names from here produced a
> broken plan on 2026-07-21; hence this warning.)

Full multi-device redesign targeting iPhone 15 Plus (430px), iPad Pro 11" (834px), and desktop (1440px). Used `uipro` design system: OLED dark fintech style, Inter + Fira Code typography, verdict glow as signature element.

- `tailwind.config.js` — added `fontFamily`: Inter as default `sans`, Fira Code as default `mono`
- `frontend/index.html` — added `viewport-fit=cover` for iPhone notch/home-bar support; Google Fonts preconnect + Inter + Fira Code stylesheet
- `index.css` — body bg deepened to `#020617` (OLED black); body font set to Inter; added `.glow-green/.glow-amber/.glow-red` text-shadow utilities (the signature element); added `.pb-bottom-nav` safe-area utility (`max(80px, 64px + env(safe-area-inset-bottom))`) for iOS home bar clearance; removed old `.scrollbar-none` duplicate (kept)
- `App.jsx` — **breakpoint shift `sm:` → `md:` throughout** so iPad Pro 11" (834px) gets desktop layout; header simplified to brand-only on mobile; desktop nav uses `hidden md:flex`; added **fixed iOS bottom nav** (`md:hidden`) with inline SVG icons (Analysis / Rankings / Watchlist), safe-area padding; main content gets `pb-bottom-nav md:!pb-8`; dashboard grid changed `lg:grid-cols-5` → `md:grid-cols-5` so iPad Pro shows side-by-side layout
- `VerdictCard.jsx` — verdict card now has **colored box-shadow glow** per verdict (BUY=green, WAIT=amber, SELL=red); verdict text gets matching `text-shadow` glow; `rounded-2xl`; watchlist button is `min-w-[44px] min-h-[44px]` touch target; price moved to name row; all `VERDICT_STYLES` now include `cardGlow` and `textGlow` inline style objects
- `IndicatorPanel.jsx` — `rounded-2xl`; indicator rows use `md:grid md:grid-cols-2` so iPad/desktop shows 2-column layout
- `RankingsPage.jsx` — **mobile: card rows** (`md:hidden`) with 44px+ touch targets and chevron; **desktop/tablet: table** (`hidden md:block`); both have skeleton loading states; market tabs min-h 44px
- `TickerSearch.jsx` — input `rounded-xl`, `py-3.5` (52px height, touch-friendly); Analyze button `min-h-[52px]`; placeholder text simplified
- `WatchlistPanel.jsx` — `w-full md:w-80`; close/remove buttons use inline SVG icons (no text `×`); row min-height 56px; footer respects `env(safe-area-inset-bottom)`; background `bg-[#0a1120]`; ticker text container uses `min-w-0 flex-1` + `truncate` on verdict label to fix iPhone overflow (`SELL / AVOID` was busting row width)
- `MarketNewsFeed.jsx` — greeting card uses `bg-slate-900/70` (no more black/50); mood bar uses `bg-slate-800`; news grid `grid-cols-1 md:grid-cols-2 lg:grid-cols-3`; cards `rounded-2xl`
- `AnalystPanel.jsx`, `KeyDrivers.jsx`, `NewsReferences.jsx` — `rounded-2xl`, `border-slate-700/60`, consistent `bg-slate-900/80 backdrop-blur-sm` surface

### Mobile responsiveness — Complete ✅ (beta 0.1, 2026-06-26)
- `App.jsx` — header split into two layers: desktop nav row (hidden on mobile, `hidden sm:flex`) + mobile bottom tab bar (`flex sm:hidden`) with underline active indicator; responsive padding `px-3 sm:px-6` / `py-6 sm:py-8`; BETA chip hidden on mobile
- `TickerSearch.jsx` — input uses `min-w-0` to prevent overflow; button text shortened to `…` on mobile; market tabs + quick-pick chips row is horizontally scrollable (`overflow-x-auto scrollbar-none`); all chips get `shrink-0` so they never wrap
- `WatchlistPanel.jsx` — drawer goes full-screen on mobile (`w-full sm:w-80`)
- `index.css` — added `.scrollbar-none` utility (`scrollbar-width: none` + webkit variant) for horizontal scroll containers

### Visual polish — Complete ✅ (2026-06-24)
- `TerrariaBackground.jsx` (NEW) — fixed SVG background: dark navy sky, 110-star field, 9×9 pixel moon with glow halo, dark pixel clouds, 5 pixel trees, 16px-grid grass+dirt ground strip. Kept as file but not rendered (image background replaced it).
- `ImageBackground.jsx` (NEW) — plain `<img>` with inline absolute positioning (`position:absolute; width:100%; height:100%; object-fit:cover`), `fetchPriority="high"`, `opacity:0` → `0.65` fade on `onLoad`. Drop `frontend/public/bg.jpg` to activate.
- `frontend/public/bg.jpg` — 264 KB background photo baked into Docker image.
- `frontend/index.html` — `<link rel="preload" href="/bg.jpg">` so browser fetches image before React boots; also changed `<title>` to "Trade Advisor".
- `backend/main.py` — HTTP middleware adds `Cache-Control: public, max-age=31536000, immutable` on 200 responses only for `/bg.*` and `/assets/*` (404s intentionally excluded to avoid caching missing avif/webp).
- `App.jsx` — view-switch slide transitions: Analysis↔Rankings slides in from correct direction (left/right) tracked via `prevViewRef`; spring easing `cubic-bezier(0.16,1,0.3,1)`.
- Loading animation replaced plain spinner with money theme: spinning 3D gold coin, 6 floating `$`/`💵`/`₿` particles, 7-bar animated candlestick chart, scrolling ticker tape. Removed "Usually 10–30s" subtext.
- `index.css` — new keyframes: `coinSpin`, `floatMoney`, `candleGrow`, `tickerScroll`, `viewSlideFromLeft`, `viewSlideFromRight`.
- `VerdictCard.jsx` — background changed to `bg-slate-900/80 backdrop-blur-sm` for readability over bg image; confidence + suggested text changed to solid white; ETF/Fund/Crypto inline badge added next to ticker name.
- `AnalystPanel.jsx` — ETF/crypto standalone chip removed; returns null for zero-analyst cases (VerdictCard handles the label); background changed to `bg-slate-900/80 backdrop-blur-sm` to match VerdictCard.
- `MarketNewsFeed.jsx` — greeting subtitle and "Market mood" label changed to solid white for readability.
- `RankingsPage.jsx` — empty state ("No rankings yet") is now a frosted glass card with a blue "⟳ Run now" button; body text changed to solid white.

### Obsidian vault documentation pass — Complete ✅ (2026-07-04)
Restructured the project's docs into a fully interlinked Obsidian graph (zero orphans) instead of
loose, unlinked planning files:
- `plan/v2_plan.md`, `plan/v3_plan.md` — moved out of root into `plan/`; deleted a stray byte-identical
  duplicate `v3_plan.md` that had been left at root
- New hub notes: `Trade Advisor — Home.md`, `Roadmap.md`, `Codebase Map.md`, `Backend.md`,
  `Frontend.md`, `Assets & Design.md`, `Deploy.md`, `Docs.md` — see "Obsidian knowledge base" above
- Every doc gained YAML frontmatter (`tags`, `status`, `version`, `created`) + a `## Related notes` /
  `## Implemented by` footer with `[[wikilinks]]` back to the code that built it
- `README.md` and `frontend/README.md` rewritten — were empty/default Vite boilerplate, now real
  project overviews
- `.obsidian/app.json` — `showUnsupportedFiles: true` + `userIgnoreFilters` (regex) to keep the graph
  clean of `node_modules/`, `dist/`, `__pycache__`, `__init__.py`, `package-lock.json`, `signals.db`
- Deleted `frontend/dist/` (stale build artifact with duplicate `bg.jpg`/`favicon.svg` that broke
  Obsidian's link resolution) and empty vault-root scaffolding files (`Welcome.md`, blank daily note,
  empty `.canvas`/`.base` files)

### Key News Drivers / Technical Indicators card alignment fix — Complete ✅ (2026-07-20)
Bottom edges of the two dashboard cards didn't line up — `KeyDrivers.jsx` (right column) rendered
taller than the `PriceChart` + `IndicatorPanel` stack (left column).
- `App.jsx` — root cause was CSS Grid's default `align-items: stretch` silently inflating the
  `leftColRef` div to match its taller sibling *before* `ResizeObserver`/`offsetHeight` measured it,
  which defeated the existing height-matching logic. Fix: added `items-start` to the grid container
  (`grid grid-cols-1 md:grid-cols-5 gap-4 md:gap-5 items-start`) so the left column reports its true
  natural height; that height is then applied to the right column wrapper via `matchHeight` state
  (`ResizeObserver` + `matchMedia('(min-width: 768px)')`, effect keyed on `result`)
- `NewsReferences` moved out of the right column entirely to a full-width row below the grid, now a
  responsive card grid (`grid-cols-1 md:grid-cols-2 lg:grid-cols-3`) instead of a single-column list;
  shows 12 articles before "Show more" (was 8)
- `KeyDrivers.jsx` — card is `h-full flex flex-col` with an internal `overflow-y-auto` list so it
  stretches to fill the matched height instead of sizing to its own content
- Verified with a headless Playwright screenshot + bounding-box measurement (not just visual read) —
  bottom edges align within 0.5px after the fix

### V4 — Battle Mode + Market Mood Ring — Complete ✅ (2026-07-21)
Full plan in `plan/implementation-plan_21-7-26.md`. Two "flashy", interaction-led features
(deliberately not engine refinements — that backlog is `plan/plan-21-7-26.md`).

- `backend/main.py` — **lifespan now pre-loads FinBERT** via `asyncio.to_thread(_load_finbert)`.
  Required by Battle Mode: `sentiment.py` holds the model in module globals with no lock, so two
  concurrent `/analyze` calls on a cold server would both call `from_pretrained()`. Same guard
  `ranking.py` already applied before its worker pool. Also makes the first analysis faster.
- `frontend/src/verdictStyles.js` (NEW) — `VERDICT_STYLES` map extracted out of `VerdictCard.jsx`
  so BattleMode and VerdictCard can't drift on verdict colors. Exports `verdictStyle(verdict)`.
- `frontend/src/format.js` (NEW) — `currencySymbol()` / `formatPrice()`. **Fixes a pre-existing
  bug**: `VerdictCard` rendered `USD326.59` because it fell back to the raw ISO code for anything
  that wasn't THB. Now `$` / `฿` / `€` / `£` / `¥`, code as fallback.
- `frontend/src/components/MoodRing.jsx` (NEW) — landing-page sentiment orb. Conic-gradient ring
  shows the bullish/neutral/bearish split; inner disc shows a 0–100 mood score (bull share of
  directional articles) with a white numeral and colored halo; hue runs red→mint on that same
  ratio. Hover/tap reveals the top 2 HIGH-impact headlines driving it. Presentational only —
  `MarketNewsFeed` computes and passes the counts, no second fetch.
- `frontend/src/components/MarketNewsFeed.jsx` — greeting card is now a 2-column flex row
  (greeting + existing mood bar on the left, orb on the right); stacks on mobile. Mood bar kept.
- `frontend/src/components/BattleMode.jsx` (NEW) — two-ticker duel. Uses **`Promise.allSettled`,
  not `Promise.all`**, so one bad ticker cannot discard the other side's result. Confidence bars
  race in (900ms, 150ms stagger), winner card gets `animate-battle-win` + full opacity, loser
  dims to 0.72. Winner by `composite_score`, tie at 2dp → "Draw", one-side-failed → "No contest".
  Calls `api.analyze` directly — **not** App's `analyze()` wrapper, which force-switches the view.
- `frontend/src/App.jsx` — four edit sites for the new view: `NAV_ORDER` (`{analysis:0, battle:1,
  rankings:2}` — a view missing here silently always slides from the left), `view` state, desktop
  nav array, mobile bottom nav `grid-cols-3` → `grid-cols-4` + new `IconSwords`.
- `frontend/src/index.css` — new `moodBreathe` + `battleWin` keyframes, both added to the existing
  `prefers-reduced-motion` block.

Verified in a real browser (Playwright, 1440px + 430px): concurrent double-`/analyze` returns
200/200 with real sentiment scores; error isolation confirmed (valid ticker still renders when the
other 404s); reduced-motion confirmed to compute `animation-name: none`.

### Mood ring → aura dots + landing readability pass — Complete ✅ (2026-07-22)
The V4 mood ring shipped as a conic-gradient donut; the hard mint|cyan|red seams read as a pie
chart, and most of the landing card's supporting text was too dim. Went conic → radial EQ bars →
**aura dots** (final) in one session.

- `MoodRing.jsx` — the ring is now **92 glowing dots in 3 concentric shells** (`SHELLS`), dense
  and bright near the core, sparser and fainter outward, which is what produces the aura falloff
  instead of three visible rings. Each dot is a positioned wrapper with an inner animated element,
  so its `auraDot` scale/opacity animation can't clobber the `rotate/translate` placement.
  Per-dot radius jitter, size, duration and delay are derived from the index so they breathe on
  independent clocks. A blurred radial haze sits under them to bind the dots into one aura.
  Core disc has its own slow `coreBreathe`.
- ~~**No hard colour seams.** `zoneStops()` / `sampleRing()` blend between zone centres.~~
  ⚠️ **Superseded the same day** — blending made the three proportions unreadable. Both functions
  are gone; see "Separated sentiment bands" below for what replaced them.
- Legibility: score numeral is white with a coloured halo; the mood word and `MOOD` caption use
  the hue lifted 42% toward white (`textColor`) — the raw sentiment hue is mid-tone and vanishes
  against the dark disc.
- `MarketNewsFeed.jsx` — greeting `text-4xl/5xl` → `text-5xl/6xl`; subtitle, source, time-ago,
  confidence %, sentiment label and mood counts all brightened and given neon `textShadow`.
  The stacked mood bar became a single feathered `linear-gradient` (matches the ring, no seams).
  Greeting column is `md:items-start md:-mt-2` so the script text sits at the top of the card.
- `topDrivers` now falls back to the most-confident articles when the feed returns **zero**
  HIGH-impact stories — common, and previously left the orb silently inert on click.
- `index.css` — `auraDot` + `coreBreathe` keyframes, both added to the `prefers-reduced-motion`
  block (verified: `animationName` computes to `none` under `reduce`). Dropped the interim
  `moodBreathe`.

### Mood ring: separated sentiment bands + per-category drivers — Complete ✅ (2026-07-22)
Blending the three sentiments into one gradient made the ratio unreadable. The orb is now three
**discrete bands** you can interrogate individually. This is the current design — the blending
described in the section above is gone.

- `buildBands()` replaces `zoneStops()`/`sampleRing()`. Each sentiment gets one contiguous arc
  sized to its share, in its own **solid** colour, with a `GAP` (0.028 turn ≈ 10°) of empty space
  between arcs. The gap does the separating, so proportions read cleanly with no hard seam to look
  at. Zones with a zero count are dropped, and the gap allowance adapts to how many remain.
- **Per-band hit areas.** `donutSector()` builds SVG arc paths over each band; the `<svg>` is
  `pointer-events: none` with `auto` only on the paths, so the core stays hoverable underneath.
  Hovering a band dims the others to 22%, swaps the core to that band's **count + name**, retitles
  the readout (`55% NEUTRAL`), and shows that sentiment's top 2 headlines. Hovering the **core**
  keeps every band lit and shows the overall drivers.
- `MarketNewsFeed.jsx` passes a `drivers` prop (`{bullish, neutral, bearish}` → top 2 by
  confidence each) alongside the existing overall `topDrivers`.
- **Dot field densified**: 3 shells / 92 dots → **6 shells / 283 dots**, sizes 4.4px → 2.6–1.4px,
  counts falling off outward, so it reads as a cloud radiating off the core rather than countable
  rings. Each shell's breath lags the one inside it, so the pulse travels outward.
  Each shell also gets a **golden-ratio angular offset** (`s * 0.618`, wrapped inside the band) —
  without it every shell starts at the same angle and the dots line up into visible radial spokes.

Three bugs found by testing in a real browser, all fixed:
- **Mobile taps did nothing.** Touch fires an emulated `mouseenter`/`click` right after
  `pointerdown`, so a tap toggled the panel open and the synthetic events instantly closed it.
  `pointerOps()` now detects real touches via `pointerType` and suppresses the mouse handlers for
  700ms after one.
- **Hovering the core dimmed every band** (orb looked dead). The dim test keyed off `hovered`,
  which includes `'core'`; it now keys off the active *band*.
- **The card resized on hover.** The readout text (`Fearful` ↔ `28% bearish`) was sizing the orb
  column, so the left column and its `flex-1` mood bar reflowed; and `Cautiously mixed` wrapped to
  two lines, changing the card height. Fixed by pinning the column to `width: SIZE`, making the
  text block `w-full whitespace-nowrap`, and shortening the middle label to **`Mixed`**
  (Euphoric / Mixed / Fearful). Verified: column 192px and card 290px across all seven possible
  label strings. **Keep mood labels short** — the readout can no longer wrap, so a long one spills.
- The driver panel sat below the orb at a fixed offset, which put it at y=500 on a 430px-tall
  landscape phone — entirely past the fold. It now sits **beside** the orb on `md:`
  (`md:right-full md:top-1/2`) and below it only on mobile, via a `--panel-top` CSS var so the
  mobile offset stays tied to `SIZE`.

#### Greeting card layout — the three knobs, and why they're not margins
`MarketNewsFeed.jsx`'s greeting card is a flex row on `md:` (text column + orb) and a stacked
column on mobile. The two layouts have **very different vertical budgets**, which has caused the
same bug twice. Knobs:

| Element | Class | Controls |
|---|---|---|
| `h2` greeting | `md:relative md:top-7` | Greeting's vertical position **only** |
| block below `h2` | `md:mt-16` | Gap between greeting and the subtitle + mood row |
| left column | `md:-mt-2` | The whole text column |

> [!warning] Position the greeting with `relative top-*`, never a margin
> The `h2` sits in a flex column whose height is stretch-linked to the orb. Any change to its
> **box** (margin, padding, font-size) re-flows the subtitle and mood row with it — measured:
> `mt-6` moved all three by 24px, `relative top-6` moved only the greeting. Same reason
> `text-*` size changes shift the block below by the height delta; add a fixed height to the
> `h2` if you want size and position to be independent.

> [!warning] Prefix layout nudges with `md:`
> The offset was originally unconditional `relative top-7`. Desktop has a 64px `md:mt-16` gap to
> absorb it; mobile has only `mb-4` (16px), so the same nudge dropped the script text **on top of**
> the subtitle. Anything added to that `h2` hits mobile too unless it's `md:`-prefixed.

## Viewing the app on a phone
Three options, cheapest first. None of these are a deploy — see "Hosting status" for that.

```bash
# 1. Same Wi-Fi — bind to all interfaces, then open http://<your-LAN-ip>:8000 on the phone
python3 -m uvicorn backend.main:app --host 0.0.0.0 --port 8000

# 2. Anywhere (laptop must stay on) — free, no account, prints a public https URL
cloudflared tunnel --url http://localhost:8000        # brew install cloudflared
```

Both serve the API **and** the React build from port 8000 — one origin, so no CORS or proxy
config. `backend/main.py:565-567` mounts `frontend/dist` as the SPA, but **`_dist.exists()` is
evaluated at import time**, so `dist/` must exist *before* the server starts — build first, then
launch, or `/` will 404 while `/health` works.

> [!warning] The tunnel serves `frontend/dist`, not the Vite dev server
> Frontend edits do **not** appear on the phone until you re-run `npm run build`. Verify what's
> actually being served by comparing the bundle hash: `curl -s <url>/ | grep -oE 'index-[^.]+\.js'`
> against `ls frontend/dist/assets/`. Local `localhost:5173` development is unaffected.

Quick-tunnel URLs are random, public (unguessable but unauthenticated), and **change every
restart** — fine for showing someone, not for a CV link.

## Running the full stack (Phase 3)

## Running the full stack (Phase 3)
```bash
# Terminal 1 — backend
cd "$HOME/Documents/Obsidian Vault/idwbp"
python3 -m uvicorn backend.main:app --port 8000 --reload

# Terminal 2 — frontend
cd "$HOME/Documents/Obsidian Vault/idwbp/frontend"
npm run dev
# Open http://localhost:5173
```

> **Port 5173 conflict:** a stale checkout at `~/Desktop/idwbp_old/frontend` sometimes has its own
> Vite dev server already running on 5173. Check first with `lsof -i :5173`; if occupied by a
> process whose `cwd` isn't this repo, start this project's frontend on another port instead of
> killing it: `npm run dev -- --port 5174 --strictPort`.

## Frontend structure
```
frontend/src/
├── App.jsx                     # Main layout, state, Analysis/Battle/Rankings nav tabs
├── api.js                      # All axios calls (analyze, chart, watchlist, rankings, analyst, market news)
├── verdictStyles.js            # Shared BUY/WAIT/SELL color + glow tokens (VerdictCard + BattleMode)
├── format.js                   # currencySymbol() / formatPrice()
├── index.css                   # Tailwind base + dark scrollbar + keyframe animations
└── components/
    ├── TickerSearch.jsx         # Input + 🇺🇸 US / 🇹🇭 Thai SET tabs with market quick-picks
    ├── VerdictCard.jsx          # BUY/WAIT/SELL badge + score bars + MarketBadge + RankBadge + watchlist
    ├── MarketBadge.jsx          # Small 🇹🇭 SET / 🇺🇸 US chip shown on VerdictCard
    ├── RankBadge.jsx            # #N ▲+2 rank chip shown on VerdictCard for universe tickers
    ├── PriceChart.jsx           # Recharts chart with close/SMA50/SMA200, period selector
    ├── IndicatorPanel.jsx       # 7 indicator votes; neutral = amber, bullish = green, bearish = red
    ├── AnalystPanel.jsx         # Consensus dots, 12-month target range bar, growth estimates; hidden for uncovered stocks; chip for ETFs/crypto
    ├── RankingsPage.jsx         # Leaderboard with US/TH tabs, ⟳ Run now button, skeleton loading, stale-data warning
    ├── BattleMode.jsx           # Two-ticker head-to-head duel, racing confidence bars, winner flourish
    ├── MoodRing.jsx             # Landing sentiment orb: 3 separated aura-dot bands, hover a band for its headlines
    ├── MarketNewsFeed.jsx       # Landing page: greeting + mood bar + MoodRing + 18 macro/geo news cards
    ├── TerrariaBackground.jsx   # Pixel-art Terraria night scene SVG (z-index -11, fallback layer)
    ├── ImageBackground.jsx      # Full-viewport bg image via <picture> AVIF/WebP/JPG (z-index -10)
    ├── KeyDrivers.jsx           # Top 5 articles with sentiment/impact badges + links
    ├── NewsReferences.jsx       # Full article list, filter by bullish/bearish/neutral
    └── WatchlistPanel.jsx       # Slide-in drawer, shows latest verdict per ticker
```

## Vite proxy config
`/analyze`, `/history`, `/news`, `/watchlist`, `/chart`, `/rankings`, `/analyst`, `/markets` all proxied to `http://localhost:8000` (dev only).

## Phase 4 — Production

### Run with Docker (single container, everything included)
```bash
cp .env.example .env          # fill in any optional vars
docker compose up --build
# Visit http://localhost:8000 — FastAPI serves both the API and the React build
```

### Hosting status — ⚠️ Railway trial expired (2026-07-21)

**Do not run `railway up` — the trial is out.** The old URL
(`https://trade-advisor-production-d49d.up.railway.app`) should be assumed dead.
Nothing is deployed right now; local dev is the only running environment.

**Migration is cheap when you get to it.** `railway.toml` is the *only* Railway-specific
file (7 lines of build + healthcheck config). The `Dockerfile` is vanilla multi-stage and
runs on any container host unchanged.

Candidate hosts, in recommended order:

1. **Hugging Face Spaces** *(recommended)* — free CPU tier has ~16 GB RAM, which is the only
   free option with room to actually enable FinBERT in production (see the ⚠️ note under
   "Sentiment model" — prod has never run it). Native Docker support; needs `app_port: 8000`
   declared in the Space `README.md` frontmatter, or switch the Dockerfile to HF's default
   7860. Right venue for an ML/NLP portfolio piece.
2. **Render free tier** — nearest like-for-like Railway swap, but 512 MB RAM means staying on
   VADER, and it cold-starts after ~15 min idle.

Caveat for any free tier: `backend/db/signals.db` is **ephemeral** — watchlist and
`daily_rankings` reset on restart. Fine for a demo; the ranking job repopulates.

### Deploy to Railway (historical — trial expired, kept for reference)

To redeploy after changes (⚠️ no longer works, trial out):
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
| GET | `/markets` | Returns `["US","TH"]` — supported market codes |
| GET | `/analyze/{ticker}` | Full analysis — cached 5 min, `?force=true` to bypass |
| GET | `/history/{ticker}` | Past signals (summary), `?limit=20` |
| GET | `/history/{ticker}/full` | Past signals with full article list, `?limit=5` |
| GET | `/news/market` | Macro/geo news for landing page — cached 10 min |
| GET | `/news/{ticker}` | News-only fetch + sentiment, no price analysis |
| GET | `/watchlist` | All watchlist tickers + latest signal |
| POST | `/watchlist/{ticker}` | Add ticker to watchlist |
| DELETE | `/watchlist/{ticker}` | Remove ticker from watchlist |
| GET | `/chart/{ticker}` | OHLCV + SMA50/SMA200, `?period=1mo\|3mo\|6mo\|1y\|2y` |
| GET | `/rankings` | Latest daily rankings — `?market=US\|TH&limit=50` |
| GET | `/rankings/{ticker}` | Rank history for a specific ticker |
| POST | `/rankings/run` | Trigger ranking job manually — `?market=US\|TH\|ALL`; runs in background |
| GET | `/analyst/{ticker}` | Analyst consensus + price targets + growth estimates |

`/analyze/{ticker}` response includes: `market`, `exchange`, `currency`, `quote_type`, `ticker_resolved`, `ticker_input`, `analyst` object.

Interactive docs at **http://localhost:8000/docs** when server is running.

`/` and all unmatched routes serve the React SPA (`frontend/dist/index.html`).

## DB location
`backend/db/signals.db` — SQLite, three tables: `signals`, `watchlist`, `daily_rankings`

## Dependencies added in V2
- `deep_translator>=1.11.4` — Thai → English translation before FinBERT
- `beautifulsoup4>=4.12.0` + `lxml>=5.0.0` — Settrade HTML scrape fallback

## Claude Code skills
- `/scrutinize` — installed at `~/.claude/commands/scrutinize.md` (user-level, available in all projects). Outsider-perspective end-to-end review of a plan, PR, or code change. Source file lives at `scrutinize/SKILL.md` in this repo. Requires a Claude Code restart to activate after first install.
- `ui-ux-pro-max` — installed at `.claude/skills/ui-ux-pro-max/` (project-level). Design intelligence skill: 67 styles, 96 palettes, 57 font pairings, 25 chart types, React/Tailwind/shadcn stack guidelines. Installed via `uipro init --ai claude` (CLI tool at `/opt/homebrew/bin/uipro` v2.2.3). Auto-triggers on UI/UX work. Core usage: `python3 .claude/skills/ui-ux-pro-max/scripts/search.py "<product keywords>" --design-system -p "Project Name"` → returns full token system (palette, typography, effects, anti-patterns). Supports `--domain style|color|typography|ux|chart|landing` for targeted lookups and `--stack react|nextjs|shadcn|html-tailwind|...` for implementation guidelines.

## Conventions
- All backend modules use relative imports (`from ..data.fetcher import ...`)
- `run.py` uses absolute imports (`from backend.analyzer.engine import run`)
- All network calls have try/except and return safe defaults on failure — never crash on a bad ticker or network timeout
- No comments unless the WHY is non-obvious
- Score convention: all pillar scores are 0–1 where 0 = fully bearish, 1 = fully bullish
