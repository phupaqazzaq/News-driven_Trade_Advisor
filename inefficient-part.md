---
aliases:
  - Pipeline Bottlenecks
  - Efficiency Analysis
tags:
  - project/trade-advisor
  - doc/analysis
  - topic/performance
status: resolved
created: 2026-05-17
---

> [!check] All 4 bottlenecks fixed
> Every problem documented below was parallelised with `ThreadPoolExecutor` / batched inference.
> Kept as the analysis of record. Back to [[Trade Advisor — Home]].

# Inefficiency Documentation

*Created: 2026-05-17*

## Summary

The app's workflow is sequential. Every step waits for the previous one to finish, even when steps are completely independent. The inefficiency is not in the algorithm of each individual step — it is in the ordering of the pipeline as a whole.

---

## Problem 1 — News sources fetched one by one

**File:** `backend/data/news.py` — `fetch_all()`

```python
articles += fetch_yahoo_rss(ticker)    # waits ~2s
articles += fetch_google_news(ticker)  # waits ~2s after Yahoo finishes
articles += fetch_seeking_alpha(ticker) # waits ~2s after Google finishes
```

All three sources are independent HTTP calls. None of them depend on each other's result. Total wall time: **~6 seconds**. Could be **~2 seconds** if run in parallel with `ThreadPoolExecutor`.

---

## Problem 2 — FinBERT called article by article

**File:** `backend/analyzer/sentiment.py` — `score_articles()`

```python
for a in articles:          # up to 47 iterations
    score_headline(a[...])  # full BERT forward pass each time, ~200ms
```

Each call pays the full model overhead individually. All 47 headlines are already available before the loop starts — they could be tokenized together and run through the model in one batched forward pass. Total wall time: **~10 seconds**. Could be **~1-2 seconds** batched.

---

## Problem 3 — Engine pipeline is a single sequential chain

**File:** `backend/analyzer/engine.py` — `run()`

```python
info     = get_info(ticker)       # HTTP ~1s
df       = get_ohlcv(ticker)      # HTTP ~2s  ← waits for info, doesn't need to
tech     = _tech_analyze(df)      # CPU ~0.1s
articles = fetch_all(ticker)      # HTTP ~6s  ← waits for technical, doesn't need to
articles = score_articles(articles)
macro    = _macro_analyze(ticker) # HTTP ~3s  ← waits for sentiment, doesn't need to
```

`fetch_all()` and `_macro_analyze()` are completely independent of the technical analysis. They could all run in parallel. Total wall time: **~20-30 seconds**. Could be **~5-7 seconds** with parallelism.

---

## Problem 4 — Watchlist scheduler runs tickers sequentially

**File:** `backend/scheduler.py`

The scheduler calls `engine.run()` for each watchlist ticker one after another. With W tickers, the full constant cost is paid W times in sequence. W=10 tickers means a full refresh takes **3-5 minutes** instead of roughly the time of a single analysis.

---

## Estimated impact

| Fix | Current | After fix |
|---|---|---|
| Parallelize news sources (Problem 1) | ~6s | ~2s |
| Batch FinBERT scoring (Problem 2) | ~10s | ~1-2s |
| Parallelize engine steps (Problem 3) | ~20-30s total | ~5-7s total |
| Parallelize watchlist scheduler (Problem 4) | W × 25s | ~25s flat |

---

## How to fix (when ready)

- **Problems 1 & 4:** `concurrent.futures.ThreadPoolExecutor` — wrap each independent call in a `submit()`, collect with `as_completed()`
- **Problem 2:** FinBERT batch inference — tokenize all headlines together, single `model(**inputs)` call, split results back per article
- **Problem 3:** Run `fetch_all` + `_macro_analyze` + `get_ohlcv/get_info` in a thread pool, join before the combine step

---

## Related notes
- 🏠 [[Trade Advisor — Home]] — project map
- 🗺️ [[PLAN]] — V1 roadmap (the pipeline this optimises)

## Files touched by the fixes
- [[news.py]] (Problem 1) · [[sentiment.py]] (Problem 2) · [[engine.py]] (Problem 3) · [[scheduler.py]] (Problem 4)
- Full file index → [[Codebase Map]]
