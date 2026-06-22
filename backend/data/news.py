import feedparser
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime

from .fetcher import get_yahoo_news


def _hours_ago(pub_time: datetime) -> float:
    if pub_time.tzinfo is None:
        pub_time = pub_time.replace(tzinfo=timezone.utc)
    return max(0.0, (datetime.now(timezone.utc) - pub_time).total_seconds() / 3600)


def impact_weight(hours: float, confidence: float) -> str:
    if hours < 6 and confidence > 0.80:
        return "HIGH"
    if hours < 24 and confidence > 0.65:
        return "MEDIUM"
    return "LOW"


def _parse_time(entry) -> datetime:
    try:
        return parsedate_to_datetime(entry.published)
    except Exception:
        pass
    try:
        import time as _time
        if entry.published_parsed:
            return datetime.fromtimestamp(_time.mktime(entry.published_parsed), tz=timezone.utc)
    except Exception:
        pass
    return datetime.now(timezone.utc)


def _from_unix(unix_ts: int) -> datetime:
    try:
        return datetime.fromtimestamp(unix_ts, tz=timezone.utc)
    except Exception:
        return datetime.now(timezone.utc)


def _fetch_rss(url: str, source_name: str, max_items: int = 12) -> list[dict]:
    try:
        feed = feedparser.parse(url, request_headers={"User-Agent": "Mozilla/5.0"})
        results = []
        for entry in feed.entries[:max_items]:
            headline = entry.get("title", "").strip()
            if not headline:
                continue
            pub = _parse_time(entry)
            results.append({
                "headline": headline,
                "source": source_name,
                "url": entry.get("link", ""),
                "published_at": pub.isoformat(),
                "hours_ago": _hours_ago(pub),
            })
        return results
    except Exception:
        return []


def fetch_yahoo_rss(ticker: str) -> list[dict]:
    url = f"https://feeds.finance.yahoo.com/rss/2.0/headline?s={ticker}&region=US&lang=en-US"
    results = _fetch_rss(url, "Yahoo Finance")

    # Supplement with yfinance news API (often has more articles)
    raw = get_yahoo_news(ticker)
    for item in raw:
        if not item["headline"]:
            continue
        pub = _from_unix(item["published_unix"])
        results.append({
            "headline": item["headline"],
            "source": item["source"],
            "url": item["url"],
            "published_at": pub.isoformat(),
            "hours_ago": _hours_ago(pub),
        })
    return results


def fetch_google_news(ticker: str) -> list[dict]:
    query = ticker.replace("-", "+") + "+stock+market"
    url = f"https://news.google.com/rss/search?q={query}&hl=en-US&gl=US&ceid=US:en"
    raw = _fetch_rss(url, "Google News")
    cleaned = []
    for a in raw:
        headline = a["headline"]
        # Google News titles include " - Source" suffix; extract the source
        if " - " in headline:
            parts = headline.rsplit(" - ", 1)
            a["headline"] = parts[0].strip()
            a["source"] = parts[1].strip()
        cleaned.append(a)
    return cleaned


def fetch_seeking_alpha(ticker: str) -> list[dict]:
    url = f"https://seekingalpha.com/api/sa/combined/{ticker.upper()}.xml"
    return _fetch_rss(url, "Seeking Alpha", max_items=8)


def _dedup_and_sort(articles: list[dict]) -> list[dict]:
    seen: set[str] = set()
    unique: list[dict] = []
    for a in articles:
        key = a["headline"].lower().strip()[:70]
        if key and key not in seen:
            seen.add(key)
            unique.append(a)
    return sorted(unique, key=lambda a: a.get("hours_ago", 9999))


def _fetch_thai_news(ticker: str) -> list[dict]:
    from .thai_news.settrade import fetch_settrade
    from .thai_news.set_official import fetch_set_official
    from .thai_news.thai_media import fetch_thai_media

    base = ticker.replace(".BK", "")
    articles: list[dict] = []
    fetchers = [fetch_settrade, fetch_set_official, fetch_thai_media]
    with ThreadPoolExecutor(max_workers=3) as executor:
        futures = [executor.submit(f, ticker) for f in fetchers]
        for future in as_completed(futures):
            try:
                articles += future.result()
            except Exception:
                pass

    # English Google News for broader context
    google_url = (
        f"https://news.google.com/rss/search?q={base}+Thailand+stock"
        "&hl=en-US&gl=TH&ceid=TH:en"
    )
    for a in _fetch_rss(google_url, "Google News"):
        a.setdefault("lang", "en")
        articles.append(a)

    return _dedup_and_sort(articles)


_MARKET_TOPICS = [
    "stock market economy",
    "geopolitics economy trade",
    "Federal Reserve interest rates inflation",
    "earnings recession GDP",
    "oil energy commodities market",
]


def fetch_market_news(max_per_topic: int = 10) -> list[dict]:
    """Fetch broad macro/geopolitical news across several topics for the landing page."""
    def _fetch_topic(query: str) -> list[dict]:
        q = query.replace(" ", "+")
        url = f"https://news.google.com/rss/search?q={q}&hl=en-US&gl=US&ceid=US:en"
        articles = _fetch_rss(url, "Google News", max_items=max_per_topic)
        for a in articles:
            if " - " in a["headline"]:
                parts = a["headline"].rsplit(" - ", 1)
                a["headline"] = parts[0].strip()
                a["source"] = parts[1].strip()
            a["lang"] = "en"
        return articles

    articles: list[dict] = []
    with ThreadPoolExecutor(max_workers=len(_MARKET_TOPICS)) as executor:
        futures = [executor.submit(_fetch_topic, t) for t in _MARKET_TOPICS]
        for future in as_completed(futures):
            try:
                articles += future.result()
            except Exception:
                pass

    return _dedup_and_sort(articles)[:40]


def fetch_all(ticker: str, market: str = "US") -> list[dict]:
    if market == "TH":
        return _fetch_thai_news(ticker)

    articles: list[dict] = []
    fetchers = [fetch_yahoo_rss, fetch_google_news, fetch_seeking_alpha]
    with ThreadPoolExecutor(max_workers=3) as executor:
        futures = [executor.submit(f, ticker) for f in fetchers]
        for future in as_completed(futures):
            try:
                articles += future.result()
            except Exception:
                pass

    return _dedup_and_sort(articles)
