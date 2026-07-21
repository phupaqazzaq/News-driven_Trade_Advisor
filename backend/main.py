"""
Trade Advisor — FastAPI backend
Run: uvicorn backend.main:app --reload  (from ~/Desktop/idwbp)
Docs: http://localhost:8000/docs
"""
import asyncio
import json
import os
from contextlib import asynccontextmanager
from datetime import datetime, timezone, timedelta
from pathlib import Path
from typing import Any

from fastapi import BackgroundTasks, Depends, FastAPI, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy import func
from sqlalchemy.orm import Session

from backend.analyzer.engine import run as _analyze, AnalysisResult
from backend.db.database import get_db, init_db
from backend.db.models import Signal, WatchlistItem, DailyRanking

# ── In-memory cache (5-minute TTL per ticker) ────────────────────────────────
_CACHE_TTL = 300
_cache: dict[str, tuple[datetime, dict]] = {}


def _get_cached(ticker: str) -> dict | None:
    if ticker in _cache:
        ts, data = _cache[ticker]
        if (datetime.now(timezone.utc) - ts).total_seconds() < _CACHE_TTL:
            return data
    return None


def _set_cached(ticker: str, data: dict) -> None:
    _cache[ticker] = (datetime.now(timezone.utc), data)


# ── Serialisation helpers ─────────────────────────────────────────────────────
def _analyst_to_dict(a) -> dict:
    return {
        "recommendation":      a.recommendation,
        "recommendation_mean": a.recommendation_mean,
        "analyst_count":       a.analyst_count,
        "target_mean":         a.target_mean,
        "target_median":       a.target_median,
        "target_high":         a.target_high,
        "target_low":          a.target_low,
        "upside_pct":          a.upside_pct,
        "eps_growth":          a.eps_growth,
        "revenue_growth":      a.revenue_growth,
        "forward_pe":          a.forward_pe,
        "forward_eps":         a.forward_eps,
    }


def _result_to_dict(r: AnalysisResult, cached: bool = False) -> dict:
    return {
        "ticker": r.ticker,
        "ticker_input": r.ticker_input,
        "ticker_resolved": r.ticker,
        "market": r.market,
        "exchange": "SET" if r.market == "TH" else r.info.get("exchange", ""),
        "analyzed_at": datetime.now(timezone.utc).isoformat(),
        "cached": cached,
        "name": r.info.get("name", r.ticker),
        "sector": r.info.get("sector", ""),
        "currency": r.info.get("currency", "THB" if r.market == "TH" else "USD"),
        "quote_type": r.info.get("quote_type", "EQUITY"),
        "current_price": r.info.get("current_price"),
        "verdict": r.verdict,
        "verdict_color": r.verdict_color,
        "composite_score": round(r.composite_score, 4),
        "confidence_pct": r.confidence_pct,
        "suggested_action": r.suggested_action,
        "scores": {
            "technical": round(r.tech_score, 4),
            "sentiment": round(r.sentiment_score, 4),
            "macro": round(r.macro.score, 4),
        },
        "technical": {
            "score": round(r.tech_score, 4),
            "votes": [
                {"name": v.name, "value": v.value, "vote": v.vote, "label": v.label}
                for v in r.tech_votes
            ],
        },
        "sentiment": {
            "score": round(r.sentiment_score, 4),
            "article_count": len(r.articles),
            "bullish_count": sum(1 for a in r.articles if a.get("sentiment") == "bullish"),
            "bearish_count": sum(1 for a in r.articles if a.get("sentiment") == "bearish"),
            "neutral_count": sum(1 for a in r.articles if a.get("sentiment") == "neutral"),
        },
        "macro": {
            "score": round(r.macro.score, 4),
            "vix": r.macro.vix,
            "yield_10y": r.macro.yield_10y,
            "yield_change_30d": round(r.macro.yield_change_30d, 4),
            "summary": r.macro.summary,
        },
        "articles": sorted(
            r.articles,
            key=lambda a: (
                {"HIGH": 3, "MEDIUM": 2, "LOW": 1}.get(a.get("impact_weight", "LOW"), 0),
                a.get("confidence", 0),
            ),
            reverse=True,
        ),
        "analyst": _analyst_to_dict(r.analyst),
    }


def _save_signal(result: AnalysisResult) -> None:
    from backend.db.database import SessionLocal
    data = _result_to_dict(result)
    db = SessionLocal()
    try:
        db.add(Signal(
            ticker=result.ticker,
            verdict=result.verdict,
            composite_score=result.composite_score,
            confidence_pct=result.confidence_pct,
            tech_score=result.tech_score,
            sentiment_score=result.sentiment_score,
            macro_score=result.macro.score,
            article_count=len(result.articles),
            suggested_action=result.suggested_action,
            full_result_json=json.dumps(data),
        ))
        db.commit()
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


# ── App lifecycle ─────────────────────────────────────────────────────────────
@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    # Pre-load FinBERT on the main thread. sentiment.py holds the model in unlocked
    # module globals, so two concurrent /analyze requests (Battle Mode fires two at
    # once) would otherwise both see _finbert_loaded=False on a cold server and race
    # on from_pretrained(). Same guard ranking.py applies before its worker pool.
    from backend.analyzer.sentiment import _load_finbert
    await asyncio.to_thread(_load_finbert)
    from backend import scheduler
    scheduler.start()
    yield
    from backend import scheduler
    scheduler.stop()


app = FastAPI(
    title="Trade Advisor API",
    description="BUY / WAIT / SELL signals powered by technical analysis, FinBERT sentiment, and macro indicators.",
    version="2.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Routes ────────────────────────────────────────────────────────────────────

@app.get("/health", tags=["health"])
def health():
    return {"status": "ok", "version": "2.0.0"}


@app.get("/analyze/{ticker}", tags=["analysis"])
async def analyze(
    ticker: str,
    force: bool = Query(False, description="Skip cache and force fresh analysis"),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    """
    Run full analysis for a ticker.
    Returns BUY / WAIT / SELL verdict with technical indicators, news references, and macro data.
    Results are cached for 5 minutes. Pass `?force=true` to bypass cache.
    """
    from backend.data.set_tickers import normalize_ticker
    ticker_input = ticker.upper().strip()
    ticker, market = normalize_ticker(ticker_input)

    if not force:
        cached = _get_cached(ticker)
        if cached:
            cached["cached"] = True
            return cached

    try:
        result: AnalysisResult = await asyncio.to_thread(_analyze, ticker_input)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Analysis failed: {exc}")

    data = _result_to_dict(result, cached=False)
    _set_cached(ticker, data)

    await asyncio.to_thread(_save_signal, result)

    return data


@app.get("/history/{ticker}", tags=["analysis"])
def history(
    ticker: str,
    limit: int = Query(20, ge=1, le=100, description="Number of past signals to return"),
    db: Session = Depends(get_db),
) -> list[dict[str, Any]]:
    """Return past signals for a ticker, newest first."""
    ticker = ticker.upper().strip()
    rows = (
        db.query(Signal)
        .filter(Signal.ticker == ticker)
        .order_by(Signal.created_at.desc())
        .limit(limit)
        .all()
    )
    return [
        {
            "id": r.id,
            "ticker": r.ticker,
            "verdict": r.verdict,
            "composite_score": r.composite_score,
            "confidence_pct": r.confidence_pct,
            "tech_score": r.tech_score,
            "sentiment_score": r.sentiment_score,
            "macro_score": r.macro_score,
            "article_count": r.article_count,
            "suggested_action": r.suggested_action,
            "analyzed_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]


@app.get("/history/{ticker}/full", tags=["analysis"])
def history_full(
    ticker: str,
    limit: int = Query(5, ge=1, le=20),
    db: Session = Depends(get_db),
) -> list[dict[str, Any]]:
    """Return full serialised past analyses (including articles) for a ticker."""
    ticker = ticker.upper().strip()
    rows = (
        db.query(Signal)
        .filter(Signal.ticker == ticker)
        .order_by(Signal.created_at.desc())
        .limit(limit)
        .all()
    )
    results = []
    for r in rows:
        try:
            data = json.loads(r.full_result_json)
            data["db_id"] = r.id
            results.append(data)
        except Exception:
            results.append({"id": r.id, "ticker": r.ticker, "error": "could not parse stored result"})
    return results


@app.get("/markets", tags=["analysis"])
def markets() -> list[str]:
    """Return supported market codes."""
    return ["US", "TH"]


_MARKET_NEWS_CACHE: tuple[datetime, list] | None = None
_MARKET_NEWS_TTL = 600  # 10 minutes


@app.get("/news/market", tags=["news"])
async def market_news() -> dict[str, Any]:
    """Fetch macro/geopolitical news for the landing page. Cached 10 minutes."""
    global _MARKET_NEWS_CACHE
    if _MARKET_NEWS_CACHE:
        ts, data = _MARKET_NEWS_CACHE
        if (datetime.now(timezone.utc) - ts).total_seconds() < _MARKET_NEWS_TTL:
            return {"articles": data, "cached": True}

    from backend.data.news import fetch_market_news
    from backend.analyzer.sentiment import score_articles
    try:
        articles = await asyncio.to_thread(fetch_market_news)
        articles = await asyncio.to_thread(score_articles, articles)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))

    _MARKET_NEWS_CACHE = (datetime.now(timezone.utc), articles)
    return {"articles": articles, "cached": False}


@app.get("/news/{ticker}", tags=["news"])
async def news(ticker: str) -> dict[str, Any]:
    """
    Fetch and score the latest news for a ticker without running the full analysis.
    Useful for a quick news-only refresh.
    """
    from backend.data.news import fetch_all
    from backend.analyzer.sentiment import score_articles
    from backend.data.set_tickers import normalize_ticker

    ticker_input = ticker.upper().strip()
    ticker, market = normalize_ticker(ticker_input)
    try:
        articles = await asyncio.to_thread(fetch_all, ticker, market)
        articles = await asyncio.to_thread(score_articles, articles)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))

    sorted_articles = sorted(
        articles,
        key=lambda a: (
            {"HIGH": 3, "MEDIUM": 2, "LOW": 1}.get(a.get("impact_weight", "LOW"), 0),
            a.get("confidence", 0),
        ),
        reverse=True,
    )
    bullish = sum(1 for a in articles if a.get("sentiment") == "bullish")
    bearish = sum(1 for a in articles if a.get("sentiment") == "bearish")

    return {
        "ticker": ticker,
        "fetched_at": datetime.now(timezone.utc).isoformat(),
        "article_count": len(articles),
        "bullish_count": bullish,
        "bearish_count": bearish,
        "neutral_count": len(articles) - bullish - bearish,
        "articles": sorted_articles,
    }


@app.get("/watchlist", tags=["watchlist"])
def get_watchlist(db: Session = Depends(get_db)) -> list[dict[str, Any]]:
    """Return all watchlist tickers with their most recent signal summary."""
    items = db.query(WatchlistItem).order_by(WatchlistItem.added_at.desc()).all()
    result = []
    for item in items:
        latest = (
            db.query(Signal)
            .filter(Signal.ticker == item.ticker)
            .order_by(Signal.created_at.desc())
            .first()
        )
        result.append({
            "ticker": item.ticker,
            "added_at": item.added_at.isoformat() if item.added_at else None,
            "latest_signal": {
                "verdict": latest.verdict,
                "composite_score": latest.composite_score,
                "confidence_pct": latest.confidence_pct,
                "analyzed_at": latest.created_at.isoformat() if latest.created_at else None,
            } if latest else None,
        })
    return result


@app.post("/watchlist/{ticker}", status_code=201, tags=["watchlist"])
def add_to_watchlist(ticker: str, db: Session = Depends(get_db)) -> dict[str, str]:
    """Add a ticker to the watchlist for hourly auto-refresh."""
    ticker = ticker.upper().strip()
    existing = db.query(WatchlistItem).filter(WatchlistItem.ticker == ticker).first()
    if existing:
        raise HTTPException(status_code=409, detail=f"{ticker} is already on the watchlist.")
    db.add(WatchlistItem(ticker=ticker))
    db.commit()
    return {"message": f"{ticker} added to watchlist."}


@app.delete("/watchlist/{ticker}", tags=["watchlist"])
def remove_from_watchlist(ticker: str, db: Session = Depends(get_db)) -> dict[str, str]:
    """Remove a ticker from the watchlist."""
    ticker = ticker.upper().strip()
    item = db.query(WatchlistItem).filter(WatchlistItem.ticker == ticker).first()
    if not item:
        raise HTTPException(status_code=404, detail=f"{ticker} is not on the watchlist.")
    db.delete(item)
    db.commit()
    return {"message": f"{ticker} removed from watchlist."}


@app.get("/chart/{ticker}", tags=["chart"])
async def chart_data(
    ticker: str,
    period: str = Query("6mo", description="1mo | 3mo | 6mo | 1y | 2y"),
) -> dict[str, Any]:
    """
    Return OHLCV + SMA50 + SMA200 for charting.
    SMAs are computed on 2y of data so the lines are accurate even for short periods.
    """
    import pandas as pd
    from backend.data.fetcher import get_ohlcv

    ticker = ticker.upper().strip()
    valid = {"1mo", "3mo", "6mo", "1y", "2y"}
    if period not in valid:
        raise HTTPException(status_code=400, detail=f"period must be one of {valid}")

    try:
        df_full = await asyncio.to_thread(get_ohlcv, ticker, "2y")
        df_full["sma50"] = df_full["Close"].rolling(50).mean()
        df_full["sma200"] = df_full["Close"].rolling(200).mean()

        period_days = {"1mo": 30, "3mo": 90, "6mo": 180, "1y": 365, "2y": 730}
        df = df_full.iloc[-period_days[period]:]

        return {
            "ticker": ticker,
            "period": period,
            "dates": [str(d.date()) for d in df.index],
            "close": [round(float(v), 2) for v in df["Close"]],
            "sma50": [round(float(v), 2) if pd.notna(v) else None for v in df["sma50"]],
            "sma200": [round(float(v), 2) if pd.notna(v) else None for v in df["sma200"]],
            "volume": [int(v) for v in df["Volume"]],
        }
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))


@app.get("/rankings", tags=["rankings"])
def get_rankings(
    market: str = Query("US", description="US | TH"),
    limit: int = Query(50, ge=1, le=100),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    """Return the latest daily rankings for a market."""
    market = market.upper()
    latest_at = db.query(func.max(DailyRanking.analyzed_at)).filter(
        DailyRanking.market == market
    ).scalar()
    if not latest_at:
        return {"market": market, "rankings": [], "analyzed_at": None, "hours_ago": None}

    cutoff = latest_at - timedelta(hours=1)
    rows = (
        db.query(DailyRanking)
        .filter(DailyRanking.market == market, DailyRanking.analyzed_at >= cutoff)
        .order_by(DailyRanking.rank)
        .limit(limit)
        .all()
    )
    hours_ago = round((datetime.now(timezone.utc) - latest_at.replace(tzinfo=timezone.utc)).total_seconds() / 3600, 1)
    return {
        "market": market,
        "analyzed_at": latest_at.isoformat(),
        "hours_ago": hours_ago,
        "rankings": [
            {
                "rank":            r.rank,
                "ticker":          r.ticker,
                "composite_score": r.composite_score,
                "verdict":         r.verdict,
                "rank_change":     r.rank_change,
            }
            for r in rows
        ],
    }


@app.get("/rankings/{ticker}", tags=["rankings"])
def get_ticker_rank_history(
    ticker: str,
    limit: int = Query(30, ge=1, le=100),
    db: Session = Depends(get_db),
) -> list[dict[str, Any]]:
    """Return rank history for a specific ticker (newest first)."""
    from backend.data.set_tickers import normalize_ticker
    resolved, _ = normalize_ticker(ticker.upper().strip())
    rows = (
        db.query(DailyRanking)
        .filter(DailyRanking.ticker == resolved)
        .order_by(DailyRanking.analyzed_at.desc())
        .limit(limit)
        .all()
    )
    return [
        {
            "rank":            r.rank,
            "market":          r.market,
            "composite_score": r.composite_score,
            "verdict":         r.verdict,
            "rank_change":     r.rank_change,
            "analyzed_at":     r.analyzed_at.isoformat() if r.analyzed_at else None,
        }
        for r in rows
    ]


@app.post("/rankings/run", tags=["rankings"])
def trigger_rankings(
    market: str = Query("ALL", description="US | TH | ALL"),
    background_tasks: BackgroundTasks = BackgroundTasks(),
) -> dict[str, str]:
    """Trigger a ranking run in the background. Returns immediately; results available in ~35–60s."""
    from backend.ranking import run_universe_rankings
    markets = ["US", "TH"] if market.upper() == "ALL" else [market.upper()]
    for m in markets:
        background_tasks.add_task(run_universe_rankings, m)
    return {"message": f"Rankings run started for {', '.join(markets)}. Refresh in ~60 seconds."}


@app.get("/analyst/{ticker}", tags=["analyst"])
async def get_analyst(ticker: str) -> dict[str, Any]:
    """Return analyst consensus, price targets, and growth estimates for a ticker."""
    from backend.data.set_tickers import normalize_ticker
    from backend.data.fetcher import get_analyst_info
    ticker_input = ticker.upper().strip()
    resolved, _ = normalize_ticker(ticker_input)
    try:
        info = await asyncio.to_thread(get_analyst_info, resolved)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))
    curr = info.get("current_price")
    t_mean = info.get("target_mean")
    upside = round((t_mean - curr) / curr * 100, 1) if t_mean and curr else None
    return {
        "ticker":               resolved,
        "recommendation_key":   info.get("recommendation_key"),
        "recommendation_mean":  info.get("recommendation_mean"),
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


# ── Static asset cache headers ────────────────────────────────────────────────
# Vite hashes JS/CSS filenames so they can be cached forever.
# Background images have no hash, so we set a 1-year cache explicitly.
@app.middleware("http")
async def add_cache_headers(request: Request, call_next):
    response = await call_next(request)
    if response.status_code != 200:
        return response
    path = request.url.path
    if path.startswith("/assets/") or path.startswith("/bg."):
        response.headers["Cache-Control"] = "public, max-age=31536000, immutable"
    return response


# ── Serve React build in production ──────────────────────────────────────────
_dist = Path(__file__).parent.parent / "frontend" / "dist"
if _dist.exists():
    app.mount("/", StaticFiles(directory=str(_dist), html=True), name="spa")
