"""Hourly background refresh of all watchlist tickers with verdict-change alerts."""
import json
from apscheduler.schedulers.background import BackgroundScheduler
from apscheduler.triggers.interval import IntervalTrigger

_scheduler = BackgroundScheduler(timezone="UTC")


def _previous_verdict(ticker: str, db) -> str | None:
    from backend.db.models import Signal
    row = (
        db.query(Signal)
        .filter(Signal.ticker == ticker)
        .order_by(Signal.created_at.desc())
        .first()
    )
    return row.verdict if row else None


def _refresh_watchlist() -> None:
    from backend.db.database import SessionLocal
    from backend.db.models import WatchlistItem, Signal
    from backend.analyzer.engine import run as analyze
    from backend.alerts import send_verdict_change

    db = SessionLocal()
    try:
        tickers = [row.ticker for row in db.query(WatchlistItem).all()]
    finally:
        db.close()

    for ticker in tickers:
        try:
            # Snapshot the previous verdict before the new analysis
            snap_db = SessionLocal()
            try:
                prev_verdict = _previous_verdict(ticker, snap_db)
            finally:
                snap_db.close()

            result = analyze(ticker)

            # Build the serialisable dict (reuse main.py helper without importing it)
            result_dict = {
                "ticker": result.ticker,
                "verdict": result.verdict,
                "scores": {
                    "technical": round(result.tech_score, 4),
                    "sentiment": round(result.sentiment_score, 4),
                    "macro": round(result.macro.score, 4),
                },
                "articles": result.articles,
                "suggested_action": result.suggested_action,
            }

            save_db = SessionLocal()
            try:
                save_db.add(Signal(
                    ticker=result.ticker,
                    verdict=result.verdict,
                    composite_score=result.composite_score,
                    confidence_pct=result.confidence_pct,
                    tech_score=result.tech_score,
                    sentiment_score=result.sentiment_score,
                    macro_score=result.macro.score,
                    article_count=len(result.articles),
                    suggested_action=result.suggested_action,
                    full_result_json=json.dumps(result_dict),
                ))
                save_db.commit()
            finally:
                save_db.close()

            print(f"[scheduler] {ticker} → {result.verdict}")

            # Fire alert if verdict changed
            if prev_verdict and prev_verdict != result.verdict:
                send_verdict_change(ticker, prev_verdict, result.verdict, result_dict)

        except Exception as exc:
            print(f"[scheduler] failed to refresh {ticker}: {exc}")


def start() -> None:
    _scheduler.add_job(
        _refresh_watchlist,
        IntervalTrigger(hours=1),
        id="watchlist_refresh",
        replace_existing=True,
    )
    _scheduler.start()
    print("[scheduler] started — watchlist refresh every 1 hour")


def stop() -> None:
    if _scheduler.running:
        _scheduler.shutdown(wait=False)
