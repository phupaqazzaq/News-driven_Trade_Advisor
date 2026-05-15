from dataclasses import dataclass

from ..data.fetcher import get_ohlcv

# Tickers that ARE the broad market — use QQQ as reference instead of SPY
_MARKET_TICKERS = {"SPY", "SPX", "^GSPC", "IVV", "VOO", "SPLG"}


@dataclass
class MacroSignal:
    vix: float
    vix_vote: int
    yield_10y: float
    yield_change_30d: float
    yield_vote: int
    market_trend_vote: int
    score: float          # 0–1
    summary: str


def analyze(ticker: str) -> MacroSignal:
    # ── VIX ──────────────────────────────────────────────────────────────
    vix = 20.0
    vix_vote = 0
    try:
        vix_df = get_ohlcv("^VIX", period="1mo")
        vix = float(vix_df["Close"].iloc[-1])
    except Exception:
        pass

    if vix > 30:
        vix_vote = -1
        vix_label = f"VIX {vix:.1f} — high fear"
    elif vix > 20:
        vix_vote = 0
        vix_label = f"VIX {vix:.1f} — elevated"
    else:
        vix_vote = 1
        vix_label = f"VIX {vix:.1f} — calm market"

    # ── 10-year Treasury yield (^TNX) ────────────────────────────────────
    yield_now = 4.5
    yield_change = 0.0
    yield_vote = 0
    try:
        tnx_df = get_ohlcv("^TNX", period="3mo")
        yield_now = float(tnx_df["Close"].iloc[-1])
        lookback = min(30, len(tnx_df) - 1)
        yield_change = yield_now - float(tnx_df["Close"].iloc[-lookback])
    except Exception:
        pass

    if yield_change > 0.50:
        yield_vote = -1
        yield_label = f"10Y yield +{yield_change:.2f}% in 30d (rising sharply)"
    elif yield_change < -0.30:
        yield_vote = 1
        yield_label = f"10Y yield {yield_change:.2f}% in 30d (falling, equity tailwind)"
    else:
        yield_vote = 0
        yield_label = f"10Y yield {yield_change:+.2f}% in 30d (stable)"

    # ── Broad market trend ───────────────────────────────────────────────
    ref = "QQQ" if ticker.upper() in _MARKET_TICKERS else "SPY"
    market_vote = 0
    try:
        mdf = get_ohlcv(ref, period="1y")
        sma50 = float(mdf["Close"].rolling(50).mean().iloc[-1])
        sma200 = float(mdf["Close"].rolling(200).mean().iloc[-1])
        mkt_price = float(mdf["Close"].iloc[-1])
        if mkt_price > sma50 and sma50 > sma200:
            market_vote = 1
        elif mkt_price < sma50 or sma50 < sma200:
            market_vote = -1
    except Exception:
        pass

    mkt_label = {1: f"{ref} in uptrend", -1: f"{ref} in downtrend", 0: f"{ref} mixed"}[market_vote]

    # ── Combine ──────────────────────────────────────────────────────────
    raw = (vix_vote + yield_vote + market_vote) / 3
    score = (raw + 1) / 2

    summary = f"{vix_label}  ·  {yield_label}  ·  {mkt_label}"
    return MacroSignal(
        vix=vix,
        vix_vote=vix_vote,
        yield_10y=yield_now,
        yield_change_30d=yield_change,
        yield_vote=yield_vote,
        market_trend_vote=market_vote,
        score=score,
        summary=summary,
    )
