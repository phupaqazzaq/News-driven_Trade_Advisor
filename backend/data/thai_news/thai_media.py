from ..news import _fetch_rss

_SOURCES = [
    ("https://www.kaohoon.com/feed", "Kaohoon", "th"),
    ("https://www.bangkokpost.com/rss/data/business.xml", "Bangkok Post", "en"),
    ("https://www.thansettakij.com/feed", "Thansettakij", "th"),
    ("https://www.bangkokbiznews.com/rss/", "Krungthep Turakij", "th"),
]


def fetch_thai_media(ticker: str) -> list[dict]:
    base = ticker.replace(".BK", "").upper()
    all_articles: list[dict] = []
    for url, source, lang in _SOURCES:
        articles = _fetch_rss(url, source, max_items=8)
        for a in articles:
            a["lang"] = lang
        relevant = [a for a in articles if base.lower() in a.get("headline", "").lower()]
        # Bangkok Post: include broad market articles even without ticker match
        if not relevant and source == "Bangkok Post":
            all_articles.extend(articles[:4])
        else:
            all_articles.extend(relevant[:4])
    return all_articles
