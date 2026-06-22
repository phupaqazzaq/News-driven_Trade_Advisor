"""Hourly watchlist refresh + daily 11:00 UTC universe ranking job."""
import json
from concurrent.futures import ThreadPoolExecutor, as_completed
from apscheduler.schedulers.background import BackgroundScheduler
from apscheduler.triggers.interval import IntervalTrigger
from apscheduler.triggers.cron import CronTrigger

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


def _refresh_one(ticker: str) -> None:
    from backend.db.database import SessionLocal
    from backend.db.models import Signal
    from backend.analyzer.engine import run as analyze
    from backend.alerts import send_verdict_change

    snap_db = SessionLocal()
    try:
        prev_verdict = _previous_verdict(ticker, snap_db)
    finally:
        snap_db.close()

    result = analyze(ticker)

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

    if prev_verdict and prev_verdict != result.verdict:
        send_verdict_change(ticker, prev_verdict, result.verdict, result_dict)


def _refresh_watchlist() -> None:
    from backend.db.database import SessionLocal
    from backend.db.models import WatchlistItem

    db = SessionLocal()
    try:
        tickers = [row.ticker for row in db.query(WatchlistItem).all()]
    finally:
        db.close()

    if not tickers:
        return

    with ThreadPoolExecutor(max_workers=min(len(tickers), 5)) as executor:
        futures = {executor.submit(_refresh_one, t): t for t in tickers}
        for future in as_completed(futures):
            ticker = futures[future]
            try:
                future.result()
            except Exception as exc:
                print(f"[scheduler] failed to refresh {ticker}: {exc}")


def _run_all_rankings() -> None:
    from backend.ranking import run_universe_rankings
    for market in ("US", "TH"):
        try:
            n = run_universe_rankings(market)
            print(f"[scheduler] rankings {market} → {n} tickers ranked")
        except Exception as exc:
            print(f"[scheduler] rankings {market} failed: {exc}")


def start() -> None:
    _scheduler.add_job(
        _refresh_watchlist,
        IntervalTrigger(hours=1),
        id="watchlist_refresh",
        replace_existing=True,
    )
    _scheduler.add_job(
        _run_all_rankings,
        CronTrigger(hour=11, timezone="UTC"),
        id="daily_rankings",
        replace_existing=True,
    )
    _scheduler.start()
    print("[scheduler] started — watchlist refresh every 1 hour, rankings daily at 11:00 UTC")


def stop() -> None:
    if _scheduler.running:
        _scheduler.shutdown(wait=False)
