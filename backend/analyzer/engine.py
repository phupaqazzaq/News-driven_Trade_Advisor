from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass

from ..data.fetcher import get_ohlcv, get_info
from ..data.news import fetch_all
from .technical import analyze as _tech_analyze, IndicatorVote
from .sentiment import score_articles, compute_sentiment_score
from .macro import analyze as _macro_analyze, MacroSignal

WEIGHTS = {"technical": 0.60, "sentiment": 0.25, "macro": 0.15}


@dataclass
class AnalysisResult:
    ticker: str
    info: dict
    verdict: str            # "BUY" | "WAIT" | "SELL / AVOID"
    verdict_color: str      # "green" | "yellow" | "red"
    composite_score: float  # 0–1
    confidence_pct: int
    tech_score: float
    tech_votes: list[IndicatorVote]
    sentiment_score: float
    articles: list[dict]    # each has sentiment, confidence, impact_weight, url, etc.
    macro: MacroSignal
    suggested_action: str


def _verdict(score: float) -> tuple[str, str]:
    if score >= 0.62:
        return "BUY", "green"
    if score >= 0.42:
        return "WAIT", "yellow"
    return "SELL / AVOID", "red"


def _suggested_action(verdict: str, tech_votes: list[IndicatorVote], articles: list[dict]) -> str:
    if verdict == "BUY":
        return "Technical and sentiment conditions favor entry. Consider scaling in gradually rather than going all-in at once."
    if verdict == "SELL / AVOID":
        return "Multiple indicators signal weakness. Consider reducing exposure or waiting for reversal confirmation before entering."
    # WAIT
    rsi = next((v for v in tech_votes if v.name == "RSI"), None)
    macd = next((v for v in tech_votes if v.name == "MACD"), None)
    hint = ""
    if rsi and rsi.value > 60:
        hint = "Watch for RSI to cool below 55."
    elif macd and macd.vote == -1:
        hint = "Watch for a MACD bullish crossover."
    else:
        bearish_high = [a for a in articles if a.get("sentiment") == "bearish" and a.get("impact_weight") == "HIGH"]
        if bearish_high:
            hint = "Sentiment is dragging the score down — monitor news flow."
    return f"Mixed signals — hold off for now. {hint}".strip()


def run(ticker: str) -> AnalysisResult:
    ticker = ticker.upper().strip()

    with ThreadPoolExecutor(max_workers=4) as executor:
        f_info = executor.submit(get_info, ticker)
        f_ohlcv = executor.submit(get_ohlcv, ticker)
        f_articles = executor.submit(fetch_all, ticker)
        f_macro = executor.submit(_macro_analyze, ticker)
        info = f_info.result()
        df = f_ohlcv.result()
        articles = f_articles.result()
        macro = f_macro.result()

    tech_score, tech_votes = _tech_analyze(df)
    articles = score_articles(articles)
    sent_score = compute_sentiment_score(articles)

    composite = (
        tech_score * WEIGHTS["technical"]
        + sent_score * WEIGHTS["sentiment"]
        + macro.score * WEIGHTS["macro"]
    )

    verdict, color = _verdict(composite)
    confidence_pct = int(abs(composite - 0.5) * 200)
    action = _suggested_action(verdict, tech_votes, articles)

    return AnalysisResult(
        ticker=ticker,
        info=info,
        verdict=verdict,
        verdict_color=color,
        composite_score=composite,
        confidence_pct=confidence_pct,
        tech_score=tech_score,
        tech_votes=tech_votes,
        sentiment_score=sent_score,
        articles=articles,
        macro=macro,
        suggested_action=action,
    )
