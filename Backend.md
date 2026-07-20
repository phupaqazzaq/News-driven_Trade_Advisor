---
aliases:
  - Backend
  - Python API
tags:
  - project/trade-advisor
  - moc
  - code
  - backend
status: active
updated: 2026-07-03
---

# 🐍 Backend

Python signal engine + FastAPI server. Parent: [[Codebase Map]] · siblings: [[Frontend]] · [[Assets & Design]].

## ▶️ Entry points
- [[run.py]] — CLI entry; ticker → verdict, handles all rich terminal display
- [[main.py]] — FastAPI app; all 15 HTTP endpoints, serves the React SPA

## 🧠 Signal engine — `backend/analyzer/`
- [[engine.py]] — combines all pillars → `AnalysisResult`; call `engine.run(ticker)`
- [[technical.py]] — 7 indicators (RSI, MACD, SMA50/200, Bollinger, Volume, ADX) → score + votes **(60%)**
- [[sentiment.py]] — FinBERT / VADER scoring + Thai translation **(25%)**
- [[macro.py]] — US (VIX/10Y/SPY) or Thai (SETV/TH10Y/SETI) macro branch **(15%)**

## 📥 Data layer — `backend/data/`
- [[fetcher.py]] — yfinance wrappers: OHLCV, info, analyst info, Yahoo news
- [[news.py]] — `fetch_all(ticker, market)` + `fetch_market_news()` for the landing feed
- [[analyst.py]] — `AnalystData` dataclass + `fetch_analyst_data(ticker)`
- [[universe.py]] — US_UNIVERSE ticker list for daily rankings
- [[set_tickers.py]] — SET50 list, `detect_market()`, `normalize_ticker()`
- [[settrade.py]] — Settrade RSS + scrape fallback (Thai)
- [[set_official.py]] — SET.or.th announcements RSS (Thai)
- [[thai_media.py]] — Kaohoon / Bangkok Post / Thansettakij / Bangkokbiznews RSS

## 🗄️ Persistence & jobs — `backend/`
- [[models.py]] — `Signal`, `WatchlistItem`, `DailyRanking` ORM models
- [[database.py]] — SQLite / PostgreSQL engine, `SessionLocal`, `init_db()`
- [[ranking.py]] — `run_universe_rankings(market)`: bulk engine run + rank + persist
- [[scheduler.py]] — APScheduler hourly refresh + daily ranking job (11:00 UTC)
- [[alerts.py]] — HTML email sender on verdict change

## 📦 Dependencies
- [[requirements.txt]] — Python deps (yfinance, pandas, FastAPI, transformers, …)

---

## Related notes
- 🧩 [[Codebase Map]] · 🖥️ [[Frontend]] · 🏠 [[Trade Advisor — Home]]
- Plans: [[PLAN]] · [[v2_plan]] · [[v3_plan]] · ⚡ [[inefficient-part]]

#project/trade-advisor #backend
