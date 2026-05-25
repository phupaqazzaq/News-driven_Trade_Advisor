from ..news import _fetch_rss


def fetch_set_official(ticker: str) -> list[dict]:
    base = ticker.replace(".BK", "").upper()
    articles = _fetch_rss("https://www.set.or.th/en/market/news/rss", "SET Official")
    for a in articles:
        a.setdefault("lang", "en")

    filtered = [a for a in articles if base.lower() in a.get("headline", "").lower()]
    return filtered if filtered else articles[:6]
