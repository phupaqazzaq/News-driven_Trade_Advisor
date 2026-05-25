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


def _thai_macro(ticker: str) -> MacroSignal:
    # ── SETV (Thai volatility proxy) ─────────────────────────────────────
    setv = 20.0
    setv_vote = 0
    try:
        setv_df = get_ohlcv("^SETV", period="1mo")
        setv = float(setv_df["Close"].iloc[-1])
    except Exception:
        try:
            seti_df = get_ohlcv("^SETI", period="1mo")
            h = seti_df["High"].mean()
            lo = seti_df["Low"].mean()
            cl = seti_df["Close"].mean()
            if cl > 0:
                setv = round((h - lo) / cl * 100 * 10, 1)
        except Exception:
            pass

    if setv > 30:
        setv_vote = -1
        setv_label = f"SETV {setv:.1f} — high fear"
    elif setv > 20:
        setv_vote = 0
        setv_label = f"SETV {setv:.1f} — elevated"
    else:
        setv_vote = 1
        setv_label = f"SETV {setv:.1f} — calm market"

    # ── Thai 10Y government bond yield ───────────────────────────────────
    yield_now = 2.8
    yield_change = 0.0
    yield_vote = 0
    try:
        th10y_df = get_ohlcv("TH10Y=RR", period="3mo")
        yield_now = float(th10y_df["Close"].iloc[-1])
        lookback = min(30, len(th10y_df) - 1)
        yield_change = yield_now - float(th10y_df["Close"].iloc[-lookback])
    except Exception:
        pass

    if yield_change > 0.50:
        yield_vote = -1
        yield_label = f"Thai 10Y +{yield_change:.2f}% in 30d (rising)"
    elif yield_change < -0.30:
        yield_vote = 1
        yield_label = f"Thai 10Y {yield_change:.2f}% in 30d (falling, tailwind)"
    else:
        yield_vote = 0
        yield_label = f"Thai 10Y {yield_change:+.2f}% in 30d (stable)"

    # ── SET Index trend ───────────────────────────────────────────────────
    market_vote = 0
    try:
        mdf = get_ohlcv("^SETI", period="1y")
        sma50 = float(mdf["Close"].rolling(50).mean().iloc[-1])
        sma200 = float(mdf["Close"].rolling(200).mean().iloc[-1])
        mkt_price = float(mdf["Close"].iloc[-1])
        if mkt_price > sma50 and sma50 > sma200:
            market_vote = 1
        elif mkt_price < sma50 or sma50 < sma200:
            market_vote = -1
    except Exception:
        pass

    mkt_label = {
        1: "SET Index in uptrend",
        -1: "SET Index in downtrend",
        0: "SET Index mixed",
    }[market_vote]

    raw = (setv_vote + yield_vote + market_vote) / 3
    score = (raw + 1) / 2
    summary = f"{setv_label}  ·  {yield_label}  ·  {mkt_label}"
    return MacroSignal(
        vix=setv,
        vix_vote=setv_vote,
        yield_10y=yield_now,
        yield_change_30d=yield_change,
        yield_vote=yield_vote,
        market_trend_vote=market_vote,
        score=score,
        summary=summary,
    )


def analyze(ticker: str, market: str = "US") -> MacroSignal:
    if market == "TH":
        return _thai_macro(ticker)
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
