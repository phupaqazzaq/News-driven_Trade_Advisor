import json
import requests
from datetime import datetime, timezone

from ..news import _fetch_rss

_RSS_PATTERNS = [
    "https://www.settrade.com/rss/{ticker}/news",
    "https://www.settrade.com/en/equities/quote/{ticker}/news/rss",
]


def fetch_settrade(ticker: str) -> list[dict]:
    base = ticker.replace(".BK", "").upper()

    for pattern in _RSS_PATTERNS:
        results = _fetch_rss(pattern.format(ticker=base), "Settrade")
        if results:
            for a in results:
                a.setdefault("lang", "th")
            return results

    # Fallback: scrape Next.js page
    try:
        url = f"https://www.settrade.com/th/equities/quote/{base}/news-and-research/news"
        resp = requests.get(url, headers={"User-Agent": "Mozilla/5.0"}, timeout=8)
        if resp.status_code != 200:
            return []

        try:
            from bs4 import BeautifulSoup
        except ImportError:
            return []

        soup = BeautifulSoup(resp.text, "lxml")

        script = soup.find("script", id="__NEXT_DATA__")
        if script:
            try:
                data = json.loads(script.string)
                items = (
                    data.get("props", {})
                    .get("pageProps", {})
                    .get("newsData", {})
                    .get("news", [])
                )
                results = []
                for item in items[:12]:
                    headline = item.get("title", "").strip()
                    if not headline:
                        continue
                    results.append({
                        "headline": headline,
                        "source": "Settrade",
                        "url": item.get("url", ""),
                        "published_at": datetime.now(timezone.utc).isoformat(),
                        "hours_ago": float(item.get("hoursAgo", 24)),
                        "lang": "th",
                    })
                if results:
                    return results
            except Exception:
                pass

        results = []
        for el in soup.find_all(["h2", "h3"])[:12]:
            text = el.get_text(strip=True)
            if len(text) > 10:
                a_tag = el.find("a") or el.find_parent("a")
                link = ""
                if a_tag:
                    link = a_tag.get("href", "")
                    if link and not link.startswith("http"):
                        link = "https://www.settrade.com" + link
                results.append({
                    "headline": text,
                    "source": "Settrade",
                    "url": link,
                    "published_at": datetime.now(timezone.utc).isoformat(),
                    "hours_ago": 24.0,
                    "lang": "th",
                })
        return results
    except Exception:
        return []
