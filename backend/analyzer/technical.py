import pandas as pd
from dataclasses import dataclass


@dataclass
class IndicatorVote:
    name: str
    value: float
    vote: int       # -1 bearish, 0 neutral, +1 bullish
    label: str


def _rsi(close: pd.Series, period: int = 14) -> pd.Series:
    delta = close.diff()
    gain = delta.clip(lower=0)
    loss = -delta.clip(upper=0)
    avg_gain = gain.ewm(com=period - 1, min_periods=period).mean()
    avg_loss = loss.ewm(com=period - 1, min_periods=period).mean()
    rs = avg_gain / avg_loss.where(avg_loss != 0, other=1e-10)
    return 100 - (100 / (1 + rs))


def _macd(close: pd.Series):
    ema12 = close.ewm(span=12, adjust=False).mean()
    ema26 = close.ewm(span=26, adjust=False).mean()
    line = ema12 - ema26
    signal = line.ewm(span=9, adjust=False).mean()
    return line, signal


def _bollinger_pct(close: pd.Series, period: int = 20) -> pd.Series:
    sma = close.rolling(period).mean()
    std = close.rolling(period).std()
    upper = sma + 2 * std
    lower = sma - 2 * std
    band_width = (upper - lower).where((upper - lower) != 0, other=1e-10)
    return (close - lower) / band_width


def _adx(high: pd.Series, low: pd.Series, close: pd.Series, period: int = 14) -> pd.Series:
    tr = pd.concat([
        high - low,
        (high - close.shift()).abs(),
        (low - close.shift()).abs(),
    ], axis=1).max(axis=1)

    up = high.diff()
    dn = -low.diff()
    plus_dm = up.where((up > dn) & (up > 0), 0.0)
    minus_dm = dn.where((dn > up) & (dn > 0), 0.0)

    atr = tr.ewm(com=period - 1, min_periods=period).mean()
    safe_atr = atr.where(atr != 0, other=1e-10)
    plus_di = 100 * plus_dm.ewm(com=period - 1, min_periods=period).mean() / safe_atr
    minus_di = 100 * minus_dm.ewm(com=period - 1, min_periods=period).mean() / safe_atr

    di_sum = (plus_di + minus_di).where((plus_di + minus_di) != 0, other=1e-10)
    dx = 100 * (plus_di - minus_di).abs() / di_sum
    return dx.ewm(com=period - 1, min_periods=period).mean()


def analyze(df: pd.DataFrame) -> tuple[float, list[IndicatorVote]]:
    """Return (score 0–1, list of votes). 0 = fully bearish, 1 = fully bullish."""
    close = df["Close"]
    high = df["High"]
    low = df["Low"]
    volume = df["Volume"]
    price = float(close.iloc[-1])
    votes: list[IndicatorVote] = []

    # RSI
    rsi_val = float(_rsi(close).iloc[-1])
    if rsi_val < 35:
        rv, rl = 1, f"RSI {rsi_val:.1f} — oversold (bullish)"
    elif rsi_val > 65:
        rv, rl = -1, f"RSI {rsi_val:.1f} — overbought (bearish)"
    else:
        rv, rl = 0, f"RSI {rsi_val:.1f} — neutral"
    votes.append(IndicatorVote("RSI", rsi_val, rv, rl))

    # MACD
    macd_line, sig_line = _macd(close)
    m, s = float(macd_line.iloc[-1]), float(sig_line.iloc[-1])
    pm, ps = float(macd_line.iloc[-2]), float(sig_line.iloc[-2])
    if m > s and pm <= ps:
        mv, ml = 1, "MACD fresh bullish crossover"
    elif m > s:
        mv, ml = 1, "MACD above signal line (bullish)"
    elif m < s and pm >= ps:
        mv, ml = -1, "MACD fresh bearish crossover"
    else:
        mv, ml = -1, "MACD below signal line (bearish)"
    votes.append(IndicatorVote("MACD", round(m, 4), mv, ml))

    # 200-day SMA
    sma200 = float(close.rolling(200).mean().iloc[-1])
    s200v = 1 if price > sma200 else -1
    votes.append(IndicatorVote(
        "SMA200", sma200, s200v,
        f"Price {'above' if s200v == 1 else 'below'} 200-SMA ${sma200:.2f}"
    ))

    # 50-day SMA
    sma50 = float(close.rolling(50).mean().iloc[-1])
    s50v = 1 if price > sma50 else -1
    votes.append(IndicatorVote(
        "SMA50", sma50, s50v,
        f"Price {'above' if s50v == 1 else 'below'} 50-SMA ${sma50:.2f}"
    ))

    # Bollinger Band %B
    pct_b = float(_bollinger_pct(close).iloc[-1])
    if pct_b < 0.20:
        bv, bl = 1, f"B% {pct_b:.0%} — near lower band (oversold)"
    elif pct_b > 0.80:
        bv, bl = -1, f"B% {pct_b:.0%} — near upper band (overbought)"
    else:
        bv, bl = 0, f"B% {pct_b:.0%} — mid-range (neutral)"
    votes.append(IndicatorVote("Bollinger", pct_b, bv, bl))

    # Volume trend
    vol_recent = float(volume.iloc[-5:].mean())
    vol_base = float(volume.iloc[-20:].mean())
    vol_ratio = vol_recent / (vol_base if vol_base > 0 else 1)
    up_days = int((close.iloc[-5:].diff() > 0).sum())
    if up_days >= 3 and vol_ratio > 1.1:
        vv, vl = 1, f"Volume {vol_ratio:.2f}x avg — rising on up days (bullish)"
    elif up_days <= 2 and vol_ratio > 1.1:
        vv, vl = -1, f"Volume {vol_ratio:.2f}x avg — rising on down days (bearish)"
    else:
        vv, vl = 0, f"Volume {vol_ratio:.2f}x avg — no strong signal"
    votes.append(IndicatorVote("Volume", vol_ratio, vv, vl))

    # ADX (trend strength, direction from SMA200)
    adx_val = float(_adx(high, low, close).iloc[-1])
    if adx_val > 25:
        adxv = s200v   # strong trend in SMA200 direction
        adxl = f"ADX {adx_val:.1f} — strong trend ({'up' if s200v == 1 else 'down'})"
    else:
        adxv = 0
        adxl = f"ADX {adx_val:.1f} — weak/no trend"
    votes.append(IndicatorVote("ADX", adx_val, adxv, adxl))

    raw = sum(v.vote for v in votes) / len(votes)   # -1 to +1
    score = (raw + 1) / 2                            # 0 to 1
    return score, votes
