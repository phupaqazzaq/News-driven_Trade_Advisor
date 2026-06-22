import yfinance as yf
import pandas as pd


def get_ohlcv(ticker: str, period: str = "2y") -> pd.DataFrame:
    t = yf.Ticker(ticker)
    df = t.history(period=period, auto_adjust=True)
    if df.empty:
        raise ValueError(f"No price data found for '{ticker}'. Check the ticker symbol.")
    df.index = pd.to_datetime(df.index)
    if df.index.tz is not None:
        df.index = df.index.tz_localize(None)
    return df


def get_info(ticker: str) -> dict:
    try:
        t = yf.Ticker(ticker)
        info = t.info
        return {
            "name": info.get("longName") or info.get("shortName", ticker),
            "sector": info.get("sector", ""),
            "currency": info.get("currency", "USD"),
            "quote_type": info.get("quoteType", "EQUITY"),
            "current_price": (
                info.get("regularMarketPrice")
                or info.get("currentPrice")
                or info.get("previousClose")
            ),
        }
    except Exception:
        return {"name": ticker, "sector": "", "currency": "USD", "quote_type": "EQUITY", "current_price": None}


def get_analyst_info(ticker: str) -> dict:
    """Return analyst consensus fields from yfinance with snake_case keys.
    Kept separate from get_info() so the engine hot path stays lean."""
    try:
        info = yf.Ticker(ticker).info
        curr = (
            info.get("regularMarketPrice")
            or info.get("currentPrice")
            or info.get("previousClose")
        )
        return {
            "recommendation_key":   info.get("recommendationKey"),
            "recommendation_mean":  info.get("recommendationMean"),
            "analyst_count":        info.get("numberOfAnalystOpinions", 0),
            "average_rating_label": info.get("averageAnalystRating"),
            "target_mean":          info.get("targetMeanPrice"),
            "target_median":        info.get("targetMedianPrice"),
            "target_high":          info.get("targetHighPrice"),
            "target_low":           info.get("targetLowPrice"),
            "current_price":        curr,
            "forward_pe":           info.get("forwardPE"),
            "forward_eps":          info.get("forwardEps"),
            "earnings_growth":      info.get("earningsGrowth"),
            "revenue_growth":       info.get("revenueGrowth"),
        }
    except Exception:
        return {
            "recommendation_key": None, "recommendation_mean": None,
            "analyst_count": 0, "average_rating_label": None,
            "target_mean": None, "target_median": None,
            "target_high": None, "target_low": None,
            "current_price": None, "forward_pe": None,
            "forward_eps": None, "earnings_growth": None, "revenue_growth": None,
        }


def get_yahoo_news(ticker: str, max_articles: int = 15) -> list[dict]:
    try:
        t = yf.Ticker(ticker)
        raw = t.news or []
        articles = []
        for item in raw[:max_articles]:
            articles.append({
                "headline": item.get("title", ""),
                "source": item.get("publisher", "Yahoo Finance"),
                "url": item.get("link", ""),
                "published_unix": item.get("providerPublishTime", 0),
            })
        return articles
    except Exception:
        return []
