"""Daily universe ranking job — run_universe_rankings(market)."""
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone, timedelta


def run_universe_rankings(market: str) -> int:
    from backend.data.universe import US_UNIVERSE
    from backend.data.set_tickers import SET50
    from backend.analyzer.engine import run as analyze
    from backend.analyzer.sentiment import _load_finbert
    from backend.db.database import SessionLocal
    from backend.db.models import DailyRanking

    tickers = US_UNIVERSE if market == "US" else list(SET50)

    # Pre-load FinBERT on the main thread before spawning workers.
    # sentiment.py uses module-level globals with no thread lock — without this,
    # 10 workers would simultaneously see _finbert_loaded=False and each call
    # from_pretrained(), causing a race condition on model construction.
    _load_finbert()

    results = {}
    with ThreadPoolExecutor(max_workers=10) as executor:
        futures = {executor.submit(analyze, t): t for t in tickers}
        for future in as_completed(futures):
            t = futures[future]
            try:
                results[t] = future.result()
            except Exception as exc:
                print(f"[ranking] {t} failed: {exc}")

    if not results:
        return 0

    ranked = sorted(results.values(), key=lambda r: r.composite_score, reverse=True)

    db = SessionLocal()
    try:
        now = datetime.now(timezone.utc)

        # Fetch previous run's ranks for rank_change computation.
        # Looks for rows in the 20–28 hour window to capture yesterday's 11:00 UTC run
        # regardless of minor timing drift.
        prev_start = now - timedelta(hours=28)
        prev_end = now - timedelta(hours=20)
        prev_rows = (
            db.query(DailyRanking.ticker, DailyRanking.rank)
            .filter(
                DailyRanking.market == market,
                DailyRanking.analyzed_at >= prev_start,
                DailyRanking.analyzed_at <= prev_end,
            )
            .all()
        )
        prev_map = {row.ticker: row.rank for row in prev_rows}

        for position, result in enumerate(ranked, start=1):
            prev_rank = prev_map.get(result.ticker)
            rank_change = (prev_rank - position) if prev_rank else 0
            db.add(DailyRanking(
                ticker=result.ticker,
                market=market,
                rank=position,
                composite_score=round(result.composite_score, 4),
                verdict=result.verdict,
                rank_change=rank_change,
                analyzed_at=now,
            ))

        # Prune rows older than 30 days in the same transaction
        cutoff = now - timedelta(days=30)
        db.query(DailyRanking).filter(
            DailyRanking.market == market,
            DailyRanking.analyzed_at < cutoff,
        ).delete()

        db.commit()
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()

    return len(ranked)
