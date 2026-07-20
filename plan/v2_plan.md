---
aliases:
  - V2 Plan
  - Thai Market Support
tags:
  - project/trade-advisor
  - doc/roadmap
  - market/thai
version: v2
status: complete
created: 2026-05-17
---

> [!success] Status — V2 shipped
> SET (Stock Exchange of Thailand) support is live. Builds on [[PLAN|V1]] · leads into [[v3_plan|V3]].

# Trade Advisor V2 — Thai Market Support Plan

*Created: 2026-05-17*

---

## What V2 Adds

V1 is a US-focused stock advisor (NYSE/NASDAQ tickers, Yahoo Finance + Google News, USD). V2 extends it to support the **SET (Stock Exchange of Thailand)** alongside US markets — same BUY/WAIT/SELL verdict engine, but with Thai-specific data sources, news, macro context, and sentiment handling.

The core signal engine (technical 60% / sentiment 25% / macro 15%) stays unchanged. What changes is what feeds into it.

---

## Key Design Decisions

### 1. Ticker Auto-Detection
Yahoo Finance uses the `.BK` suffix for SET-listed stocks (e.g., `ADVANC.BK`, `PTT.BK`, `AOT.BK`).

Detection logic:
```python
def detect_market(ticker: str) -> str:  # "TH" | "US"
    if ticker.upper().endswith(".BK"):
        return "TH"
    # Check against a cached SET ticker list
    if ticker.upper() in KNOWN_SET_TICKERS:
        return "TH"
    return "US"
```

Auto-normalization: if user types `ADVANC` and it's in the SET list, append `.BK` automatically so yfinance works. Show the user what was resolved: `ADVANC → ADVANC.BK (SET)`.

The OHLCV pipeline (`fetcher.py`) already works for `.BK` tickers via yfinance — no changes needed there. Technical analysis (`technical.py`) is market-agnostic.

### 2. Settrade as Primary Thai News Source
Settrade (settrade.com) is the main target for Thai market news. It carries company announcements, analyst research, and market news directly tied to SET-listed stocks.

**Approach — layered (try in order):**

1. **Settrade RSS** (preferred): Check `https://www.settrade.com/rss/` — if available, parse with `feedparser` exactly like Yahoo Finance RSS.
2. **Settrade HTTP scrape** (fallback): `requests` + `BeautifulSoup` against `https://www.settrade.com/th/equities/quote/{TICKER}/news-and-research/news`. Parse `<article>` tags or JSON embedded in `__NEXT_DATA__` (Settrade uses Next.js).
3. **SET official news** (always): `https://www.set.or.th/en/market/news` has a public RSS feed at `https://www.set.or.th/en/market/news/rss` — company-disclosed announcements (Form 56-1, earnings, material facts).

### 3. Additional Thai News Sources
Beyond Settrade, pull from Thai financial media that have RSS:

| Source | RSS URL | Notes |
|---|---|---|
| SET Official | `https://www.set.or.th/en/market/news/rss` | Company disclosures, regulatory filings |
| Kaohoon | `https://www.kaohoon.com/feed` | High-volume Thai stock news |
| Bangkok Post Business | `https://www.bangkokpost.com/rss/data/business.xml` | English, credible |
| Krungthep Turakij | `https://www.bangkokbiznews.com/rss/` | Thai, major business daily |
| Thansettakij | `https://www.thansettakij.com/feed` | Thai, finance-focused |

For Thai-language sources, headlines are translated to English before FinBERT scoring (see Section 4).

### 4. Thai Sentiment Handling
FinBERT is English-only. Thai news headlines need one of these paths:

**Option A — Translate then FinBERT (recommended for V2)**
- Use `deep_translator` (Google Translate free tier) or `googletrans` to translate Thai headline → English
- Then score with existing FinBERT pipeline
- Pros: zero model change, works immediately
- Cons: adds ~100–300ms per article, free translate has rate limits

**Option B — WangchanBERTa (future V2.1)**
- `airesearch/wangchanberta-base-att-spm-uncased` — Thai BERT from NECTEC/AI Research Thailand
- Fine-tune on a small Thai financial sentiment dataset (or use zero-shot with Thai prompts)
- Pros: no translation latency, better Thai finance understanding
- Cons: requires fine-tuning data + GPU, not plug-and-play

**V2 will ship Option A.** Option B is a V2.1 upgrade path documented but not implemented.

Translation integration in `sentiment.py`:
```python
def translate_if_needed(text: str, lang: str) -> str:
    if lang == "th":
        from deep_translator import GoogleTranslator
        return GoogleTranslator(source="th", target="en").translate(text)
    return text
```

Each article dict will carry a `"lang"` field (`"en"` or `"th"`) set by the fetcher. Sentiment module checks this before scoring.

### 5. Thai Macro Context
Replace US-specific macro signals with Thai equivalents when `market == "TH"`:

| US Macro Signal | Thai Equivalent |
|---|---|
| VIX (fear index) | SET Volatility Index (SETV) — pull via yfinance: `^SETV` if available, else estimate from SET daily range |
| S&P 500 trend | SET Index trend (`^SET.BK` or `^SETI`) |
| 10Y US Treasury yield | Thai 10Y government bond yield — pull from `TH10Y=RR` on yfinance or Bank of Thailand API |
| — | **Foreign net flow** (buy/sell by foreign institutions) — key Thai market driver, pull from SET website or Bisnews RSS |

Thai macro score logic:
- SET index above 200-SMA → bullish market trend
- SETV > 20 → elevated fear, increase caution weight
- Thai 10Y yield rising sharply → headwind for equities
- Foreign net sell > 2 consecutive days → bearish macro signal

### 6. Known SET Ticker List
Maintain a static list of the SET100 (top 100 SET tickers by market cap) in `backend/data/set_tickers.py`. Used for:
- Auto-detection without `.BK` suffix
- Pre-populating the frontend's Thai market quick-picks
- Watchlist validation

Update the list quarterly (or on demand). Start with SET50 for V2.

---

## Architecture Changes

```
backend/
├── data/
│   ├── fetcher.py          (unchanged — yfinance handles .BK natively)
│   ├── news.py             (add fetch_thai_news(), route fetch_all() by market)
│   ├── set_tickers.py      NEW — SET50/SET100 ticker list + detect_market()
│   └── thai_news/
│       ├── settrade.py     NEW — Settrade RSS + scrape fallback
│       ├── set_official.py NEW — SET.or.th RSS parser
│       └── thai_media.py   NEW — Kaohoon, Thansettakij, Bangkok Post RSS
├── analyzer/
│   ├── technical.py        (unchanged — market-agnostic math)
│   ├── sentiment.py        (add translate_if_needed(), lang-aware scoring)
│   ├── macro.py            (add thai_macro_score() branch)
│   └── engine.py           (pass market context through pipeline)
├── main.py                 (add /markets endpoint, pass market in /analyze)
└── scheduler.py            (unchanged)

frontend/src/
├── components/
│   ├── TickerSearch.jsx    (add Thai quick-picks tab, market badge)
│   ├── VerdictCard.jsx     (show market tag: SET vs NYSE, currency THB vs USD)
│   └── MarketBadge.jsx     NEW — small SET/US flag chip
```

### New API field
`/analyze/{ticker}` response gains:
```json
{
  "market": "TH",
  "exchange": "SET",
  "currency": "THB",
  "ticker_resolved": "ADVANC.BK",
  "ticker_input": "ADVANC"
}
```

---

## Development Phases

### Phase V2-1 — Thai Data Layer (start here)
- [ ] Create `backend/data/set_tickers.py` with SET50 tickers + `detect_market()` + `normalize_ticker()`
- [ ] Create `backend/data/thai_news/settrade.py` — try RSS first, fallback to HTTP scrape
- [ ] Create `backend/data/thai_news/set_official.py` — SET.or.th RSS
- [ ] Create `backend/data/thai_news/thai_media.py` — Kaohoon + Bangkok Post + Thansettakij RSS
- [ ] Update `backend/data/news.py` — `fetch_all(ticker, market)` routes to Thai or US sources
- [ ] Test with `PTT.BK`, `ADVANC.BK`, `AOT.BK` — confirm articles come through

### Phase V2-2 — Thai Sentiment
- [ ] Add `deep_translator` to `requirements.txt`
- [ ] Update `backend/analyzer/sentiment.py` — add `translate_if_needed()`, thread translation for speed
- [ ] Add `"lang"` field to article dicts in Thai fetchers
- [ ] Test: Thai headline → English translation → FinBERT → expected sentiment label

### Phase V2-3 — Thai Macro
- [ ] Update `backend/analyzer/macro.py` — branch on `market` param
- [ ] Implement `thai_macro_score()`: SET index trend + SETV + Thai 10Y yield
- [ ] Add foreign net flow signal if SET data is accessible
- [ ] Test: `engine.run("PTT.BK")` produces valid macro score

### Phase V2-4 — Backend + API
- [ ] Update `engine.py` — pass `market` through `AnalysisResult`
- [ ] Update `backend/main.py` — auto-detect market in `/analyze/{ticker}`, expose `market` in response
- [ ] Add `GET /markets` → returns `["US", "TH"]` (future-proofing for more markets)
- [ ] Add SET tickers to watchlist validation logic

### Phase V2-5 — Frontend
- [ ] `TickerSearch.jsx` — add "Thai Stocks" tab with SET50 quick-picks (PTT, ADVANC, AOT, KBANK, SCB...)
- [ ] `VerdictCard.jsx` — show `SET` vs `NYSE` badge, currency in THB when applicable
- [ ] `MarketBadge.jsx` — small flag/exchange chip component
- [ ] Update price display: format THB with `฿` symbol
- [ ] Test full flow: type `ADVANC` → resolves to `ADVANC.BK` → SET badge → Thai news panel → verdict

### Phase V2-6 — Polish + Deploy
- [ ] Update `CLAUDE.md` with V2 architecture
- [ ] Add `deep_translator` install to `Dockerfile`
- [ ] Smoke test Docker build with a Thai ticker
- [ ] Deploy to Railway, verify live URL works for both US and TH tickers
- [ ] Update `README.md` with Thai market usage examples

---

## New Dependencies

```txt
# Add to requirements.txt
deep_translator    # Thai → English translation (Option A sentiment)
beautifulsoup4     # Settrade HTML scrape fallback
lxml               # HTML parser for BeautifulSoup
```

`requests` is already available via `httpx` (already in requirements). `feedparser` already installed.

---

## Risks & Mitigations

| Risk | Mitigation |
|---|---|
| Settrade blocks scraping (bot detection) | Try RSS first; if blocked, add `User-Agent` rotation and 1–2s delay; worst case, drop Settrade and rely on SET official + Thai media RSS |
| Google Translate rate limits Thai translation | Cache translated headlines in SQLite (same key as article URL); add exponential backoff |
| SET ticker list goes stale | Store list with a `last_updated` field; log a warning if > 90 days old |
| Thai news is mostly Thai-language, translation adds latency | Translate async in a thread pool (`concurrent.futures`), cap at 10 articles per fetch |
| yfinance may not return SETV or Thai bond yield | Graceful fallback: skip that macro sub-signal, normalize score over available signals |
| `.BK` suffix confuses users | Auto-normalize on input, show resolved ticker clearly in UI: "Showing results for ADVANC.BK (SET)" |

---

## What "Done" Looks Like for V2

User types `KBANK` (or `KBANK.BK`) into the app and sees:

```
🇹🇭 SET  |  KBANK.BK  —  KASIKORN BANK

⏳ WAIT  —  52% confidence  (฿168.50)

Technical:   Neutral (RSI 51, price below 200SMA, MACD flat)
Sentiment:   Slightly Negative (4 bearish Thai/EN headlines, 2 positive)
Macro:       Caution (SET index below 200SMA, foreign net sell 3 days)

─────────────────────────────────────────────────────
KEY DRIVERS
─────────────────────────────────────────────────────
[HIGH]  🔴 BEARISH  88% confidence
        Settrade · 3 hours ago
        "KBANK Q1 profit misses estimates on rising provisions"
        → settrade.com/...

[HIGH]  🔴 BEARISH  83% confidence
        SET Official · 5 hours ago
        "KBANK files 56-1 annual report — NIM guidance lowered"
        → set.or.th/...

[MED]   🟢 BULLISH  74% confidence
        Bangkok Post · 9 hours ago
        "Thai banks well-capitalised despite loan growth slowdown"
        → bangkokpost.com/...
```

---

## Future (V3 ideas, not in scope for V2)
- WangchanBERTa fine-tuned on Thai financial sentiment (replace translation)
- Support SGX (Singapore), HKEx (Hong Kong) — same pattern, different news sources
- Thai-language UI mode (i18n)
- Integration with Bisnews or Reuters Thai for premium coverage

---

## Related notes
- 🏠 [[Trade Advisor — Home]] — project map
- 🗺️ [[PLAN]] — V1 roadmap (the base engine)
- 📊 [[v3_plan]] — V3 builds on this

## Implemented by
- [[set_tickers.py]] · [[settrade.py]] · [[set_official.py]] · [[thai_media.py]]
- Thai branches in [[sentiment.py]] · [[macro.py]] · [[news.py]]
- Full file index → [[Codebase Map]]
