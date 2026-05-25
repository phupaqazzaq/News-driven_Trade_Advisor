"""
Sentiment scoring for news articles.
Primary: FinBERT (finance-tuned BERT) — requires: pip install transformers torch
Fallback: VADER — lightweight, no extra download needed
"""
from __future__ import annotations
from concurrent.futures import ThreadPoolExecutor, as_completed

_translation_cache: dict[str, str] = {}

_finbert_loaded: bool = False
_tokenizer = None
_model = None
_label_map: dict[int, str] | None = None
_vader = None


def _load_finbert() -> bool:
    global _finbert_loaded, _tokenizer, _model, _label_map
    if _finbert_loaded:
        return True
    try:
        from transformers import AutoTokenizer, AutoModelForSequenceClassification
        import torch  # noqa: F401
        _tokenizer = AutoTokenizer.from_pretrained("ProsusAI/finbert")
        _model = AutoModelForSequenceClassification.from_pretrained("ProsusAI/finbert")
        _model.eval()
        # FinBERT label order: positive=0, negative=1, neutral=2
        _label_map = {0: "bullish", 1: "bearish", 2: "neutral"}
        _finbert_loaded = True
        return True
    except Exception:
        return False


def _load_vader():
    global _vader
    if _vader is not None:
        return _vader
    try:
        from vaderSentiment.vaderSentiment import SentimentIntensityAnalyzer
        _vader = SentimentIntensityAnalyzer()
    except ImportError:
        _vader = None
    return _vader


def _score_finbert(text: str) -> tuple[str, float]:
    import torch
    inputs = _tokenizer(text, return_tensors="pt", truncation=True, max_length=512)
    with torch.no_grad():
        logits = _model(**inputs).logits
    probs = torch.softmax(logits, dim=-1)[0]
    idx = int(probs.argmax().item())
    return _label_map[idx], float(probs[idx])


def _score_finbert_batch(texts: list[str]) -> list[tuple[str, float]]:
    import torch
    inputs = _tokenizer(texts, return_tensors="pt", truncation=True, max_length=512, padding=True)
    with torch.no_grad():
        logits = _model(**inputs).logits
    probs = torch.softmax(logits, dim=-1)
    results = []
    for i in range(len(texts)):
        idx = int(probs[i].argmax().item())
        results.append((_label_map[idx], float(probs[i][idx])))
    return results


def _score_vader(text: str) -> tuple[str, float]:
    vader = _load_vader()
    if vader is None:
        return "neutral", 0.5
    compound = vader.polarity_scores(text)["compound"]
    if compound >= 0.05:
        return "bullish", min(0.5 + abs(compound) * 0.45, 0.99)
    if compound <= -0.05:
        return "bearish", min(0.5 + abs(compound) * 0.45, 0.99)
    return "neutral", 0.5 + abs(compound) * 0.2


def score_headline(text: str) -> tuple[str, float]:
    """Return (sentiment, confidence). Tries FinBERT first, falls back to VADER."""
    if not text.strip():
        return "neutral", 0.5
    if _load_finbert():
        try:
            return _score_finbert(text)
        except Exception:
            pass
    return _score_vader(text)


def _impact_weight(hours: float, confidence: float) -> str:
    if hours < 6 and confidence > 0.80:
        return "HIGH"
    if hours < 24 and confidence > 0.65:
        return "MEDIUM"
    return "LOW"


def translate_if_needed(text: str, lang: str) -> str:
    """Translate Thai text to English for FinBERT scoring. Returns original on failure."""
    if lang != "th" or not text.strip():
        return text
    if text in _translation_cache:
        return _translation_cache[text]
    try:
        from deep_translator import GoogleTranslator
        translated = GoogleTranslator(source="th", target="en").translate(text)
        result = translated or text
        _translation_cache[text] = result
        return result
    except Exception:
        return text


def score_articles(articles: list[dict]) -> list[dict]:
    """Add sentiment, confidence, impact_weight to each article dict."""
    if not articles:
        return articles

    # Translate Thai headlines to English (up to 10, in parallel)
    thai_indices = [i for i, a in enumerate(articles) if a.get("lang") == "th"][:10]
    headlines = [a.get("headline", "") for a in articles]
    if thai_indices:
        with ThreadPoolExecutor(max_workers=min(len(thai_indices), 4)) as executor:
            futures = {executor.submit(translate_if_needed, headlines[i], "th"): i for i in thai_indices}
            for future in as_completed(futures):
                i = futures[future]
                try:
                    headlines[i] = future.result()
                except Exception:
                    pass

    if _load_finbert():
        try:
            non_empty = [(i, h) for i, h in enumerate(headlines) if h.strip()]
            scored_map: dict[int, tuple[str, float]] = {}
            if non_empty:
                indices, texts = zip(*non_empty)
                batch = _score_finbert_batch(list(texts))
                scored_map = dict(zip(indices, batch))
            for i, a in enumerate(articles):
                sentiment, confidence = scored_map.get(i, ("neutral", 0.5))
                a["sentiment"] = sentiment
                a["confidence"] = round(confidence, 3)
                a["impact_weight"] = _impact_weight(a.get("hours_ago", 999), confidence)
            return articles
        except Exception:
            pass

    for i, a in enumerate(articles):
        sentiment, confidence = _score_vader(headlines[i])
        a["sentiment"] = sentiment
        a["confidence"] = round(confidence, 3)
        a["impact_weight"] = _impact_weight(a.get("hours_ago", 999), confidence)
    return articles


def compute_sentiment_score(articles: list[dict]) -> float:
    """Weighted average sentiment score: 0 = fully bearish, 1 = fully bullish."""
    if not articles:
        return 0.5

    weight_map = {"HIGH": 3.0, "MEDIUM": 1.5, "LOW": 1.0}
    total_w = 0.0
    weighted_sum = 0.0

    for a in articles:
        w = weight_map.get(a.get("impact_weight", "LOW"), 1.0) * a.get("confidence", 0.5)
        vote = {"bullish": 1.0, "bearish": 0.0, "neutral": 0.5}.get(a.get("sentiment", "neutral"), 0.5)
        weighted_sum += w * vote
        total_w += w

    return weighted_sum / total_w if total_w > 0 else 0.5


def using_finbert() -> bool:
    return _load_finbert()
