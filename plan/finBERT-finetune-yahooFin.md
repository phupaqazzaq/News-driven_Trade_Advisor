---
aliases:
  - FinBERT Finetune
  - Yahoo Headline Corpus
tags:
  - project/trade-advisor
  - doc/roadmap
  - feature/sentiment
  - ml/finetune
version: v5
status: not-started
created: 2026-07-22
---

> [!info] Scope & order
> Build a labelled headline corpus from the existing news pipeline, correct the labels by
> hand, and fine-tune FinBERT on it. **Phase 1–6 (US/Yahoo) execute first. Phase 7 (Thai/SET)
> is deferred** but specified here because measuring the Thai failure rate is cheap and the
> collector must be built to carry Thai rows from day one or the corpus has to be rebuilt.

# FinBERT Fine-tune — Yahoo Finance headline corpus

*Created: 2026-07-22*

> [!danger] 🛑 STOP — revise the rubric before executing any phase
> **[Appendix A](#appendix-a--labelling-rubric-draft--revise-before-use) is a draft written by
> Claude, not by you.** It encodes judgement calls that are yours to make — most importantly
> whether a pure price report counts as directional, how to treat 13F/position-change filings,
> and what horizon "bullish" refers to.
>
> The rubric is the single highest-leverage artifact in this plan. Every label, the gold test
> set, the LLM pre-labelling prompt, and therefore the fine-tuned model all inherit its
> decisions. Changing it after labelling has started invalidates everything labelled before
> the change.
>
> **Read Appendix A end to end, edit it until it matches how *you* think about these headlines,
> and only then start Phase 1.** Ambiguity you leave in it becomes noise the model will
> confidently reproduce.

## Why

Sentiment is **25% of the composite score** ([[CLAUDE|CLAUDE.md]] → "Signal engine weights") and
it is the only learned component in the app — everything else is deterministic. Two problems,
both measured on 2026-07-22:

1. **Relevance.** Of 32 articles fetched for `AAPL`, **9 (28%) never mention Apple** — they were
   about Microsoft, Alphabet, and an unrelated Canadian messaging firm. Every one still gets a
   sentiment label and a weighted vote in the pillar. Nothing in the pipeline verifies that an
   article is about the ticker it was fetched for; the ticker association is *implied by the
   search query*, never checked.
2. **Model fit.** FinBERT was trained on **Financial PhraseBank** — formal analyst sentences. It
   scores those at 0.95+. On headlines it is brittle: in a 9-headline spot check it put
   *"Operating loss widened to EUR 4.2mn"* at **bullish 0.82** and *"Acme Corp smashes earnings
   expectations, raises guidance"* at **bearish 0.93**. Deleting the word `Corp` flipped the
   second to bullish 0.73.
   Ruled out as causes: the label map is correct (`0=positive→bullish`, verified against the
   model's own `id2label`), and batched inference matches single inference exactly. It is the
   model, not the code.

> [!warning] 9 headlines is an anecdote, not an error rate
> **Phase 1 exists to replace that anecdote with a number.** Do not fine-tune anything before
> there is a held-out test set — otherwise there is no way to know whether a fine-tune helped,
> or whether the relevance filter alone recovered most of the loss for free.

## What already exists (don't rebuild these)

| Asset | Where | State |
|---|---|---|
| 774 unique headlines, May 15 → Jul 22 | `signals.db` → `signals.full_result_json` | already carry FinBERT's predicted label + confidence |
| Daily news fetch across 41 US tickers | `ranking.py::run_universe_rankings` | **fetches news then discards the articles** — hook here |
| Multi-source fetchers | `data/news.py` | Yahoo RSS + yfinance API, Google News, Seeking Alpha |
| Batched FinBERT inference | `analyzer/sentiment.py` | `_score_finbert_batch`, correct and fast |

Current corpus class balance: **436 neutral / 173 bearish / 165 bullish** — heavily
neutral-skewed, which matters for the loss function and for how accuracy is reported.

---

## Phase 1 — Eval harness + baseline *(do this first)*

**Goal:** a number for "how good is FinBERT on our headlines", before changing anything.

- `scripts/export_corpus.py` — pull the 774 unique headlines out of `full_result_json` into
  `data/corpus/seed.jsonl` with `{headline, source, url, published_at, ticker_queried,
  finbert_label, finbert_confidence}`.
- Hand-label a **stratified 400–500 sample** as the gold test set. Stratify by
  `finbert_label` so all three classes are represented despite the neutral skew.
- `scripts/evaluate.py` — takes a model + a labelled jsonl, reports **macro-F1**, per-class
  precision/recall, and a confusion matrix.
  - Report macro-F1, *not* accuracy — 56% of the corpus is neutral, so a model that predicts
    neutral always scores 56% accuracy and is useless.
  - Track **bullish↔bearish confusion separately**. Predicting neutral when the truth is
    bullish costs a little; predicting bearish when the truth is bullish inverts the signal.
- Record the baseline in this file. Every later phase is measured against it.

**Exit criteria:** baseline macro-F1 for stock FinBERT is written down, and the gold test set
is frozen and never trained on.

---

## Phase 2 — Ticker relevance filter *(cheap, ship independently)*

This is **not** an ML problem and does not need the corpus. It is deployable on its own and may
recover more signal quality than the fine-tune does.

- `backend/data/relevance.py` — `mentions_ticker(headline, ticker, company_name, aliases)`.
  Ticker symbol, company name, and a small alias map (`AAPL → Apple`, `BTC-USD → Bitcoin`,
  `PTT.BK → ปตท / PTT`). Company name is already available from `get_info()`.
- Wire into `news.py::fetch_all` as a **tag, not a hard filter** at first: add
  `relevant: bool` to each article dict so the rate is observable before behaviour changes.
- Then in `compute_sentiment_score`, either drop `relevant=False` articles or give them a
  reduced weight alongside the existing HIGH/MEDIUM/LOW weighting.
- Re-run Phase 1's eval with irrelevant headlines excluded. **If macro-F1 jumps here, the
  model was never the main problem** — record that result before proceeding.

⚠️ Judgement call to settle with real data: a headline about a competitor (*"Alphabet kicks off
Mag 7 earnings"*) genuinely can move AAPL. "Mentions the ticker" is a proxy for relevance, not
relevance itself. Inspect a sample of `relevant=False` rows before making it a hard filter.

---

## Phase 3 — Automated collection

**Goal:** grow 774 → several thousand without manual work.

- `backend/db/models.py` → new `HeadlineSample` model: `headline` (unique), `source`, `url`,
  `published_at`, `ticker_queried`, `market`, `lang`, `finbert_label`, `finbert_confidence`,
  `label_ticker`, `label_direction`, `label_status` (`auto` | `reviewed`), `collected_at`.
- Hook `run_universe_rankings` (`ranking.py`) — it **already fetches news for 41 US tickers
  daily and throws the articles away**. Persist them instead. No new network cost.
- Dedup on the normalised headline, same rule as `_dedup_and_sort` (lowercased, first 70 chars).
- Expected yield: 41 tickers × ~30 articles ≈ 1,200 rows/run, heavily overlapping day to day.
  Realistically a few hundred *new* uniques per day → **~5–10k within a month**.

> [!note] RSS has no history
> These feeds return only what is current — there is no archive to backfill from. The corpus
> can only grow forward in time, which is why this phase should land early even though the
> fine-tune is later.

---

## Phase 4 — Automated pre-labelling

Two labels, two very different problems. The point is to make the human step *correction*
rather than *authoring*.

**`label_ticker`** — deterministic, reuse Phase 2's `mentions_ticker`. No model. Expect this to
be near-final without human review.

**`label_direction`** — pre-fill from one of the options below. Whichever you pick, the prompt
or heuristic must encode **[Appendix A](#appendix-a--labelling-rubric-draft--revise-before-use)
as you revised it** — a pre-label written against a different rubric than the human corrections
produces a corpus that disagrees with itself.

| Approach | Cost | Notes |
|---|---|---|
| **LLM distillation** *(recommended)* | cheap, fast | Batch headlines to Claude with a strict rubric, get `bullish/bearish/neutral`. Quality is high on exactly the colloquial phrasing FinBERT fails at. |
| Forward-return weak supervision | free | Headline at T → price move at T+1d, via `get_ohlcv`. Labels *market reaction* rather than *sentiment* — noisy (many things move price) but optimises what you actually care about. |
| FinBERT's own prediction | free | Already stored. Only useful as a starting point to correct — it bakes in the bias being fixed. |

Recommend **LLM pre-label** as the default, with forward-return as a second column for
disagreement analysis. Rows where the LLM and FinBERT disagree are the highest-value ones to
review first — that is where the corpus will teach the model the most.

**Never** let a pre-label reach the gold test set from Phase 1. That set stays human-only.

---

## Phase 5 — Human correction loop

- `scripts/export_for_review.py` → CSV, sorted by *disagreement* (LLM vs FinBERT) so the most
  informative rows come first, then by confidence.
- Correct in a spreadsheet — one column to edit, `label_direction`.
- `scripts/import_reviewed.py` → writes back, sets `label_status='reviewed'`.
- Round-trip on headline hash, not row order, so the CSV can be re-sorted or partially returned.

Target before the first fine-tune: **≥2,000 reviewed rows**, with no class below ~15% of the
total. Below roughly 1–2k, fine-tuning a 110M-parameter BERT tends to overfit and will look
good on validation while doing nothing useful in production.

---

## Phase 6 — Fine-tune + integrate

- `scripts/finetune.py` — continue training from `ProsusAI/finbert` rather than `bert-base`,
  keeping the existing 3-class head and its label order.
- Starting hyperparameters: `lr=2e-5`, `batch=16`, `3–4 epochs`, **`max_length=64`**
  (headlines are ~12 words — the current 512 is wasteful and slows every forward pass).
- Stratified train/val/test. **Test = the frozen Phase 1 gold set.**
- Handle the neutral skew with class weights or by down-sampling neutral.
- Ship only if macro-F1 beats the Phase 1 baseline **on the frozen set** by a margin worth the
  complexity. Save to `models/finbert-headlines/`; `_load_finbert()` gets a path/env override so
  the fine-tuned model is opt-in and the stock model stays the fallback.

> [!warning] Deployment reality
> `torch` and `transformers` are commented out in `requirements.txt`, so **no deployed build has
> ever run FinBERT** — production silently uses VADER ([[CLAUDE|CLAUDE.md]] → "Sentiment model").
> A fine-tuned model changes nothing in production until that is addressed, and a custom model
> means shipping weights in the image, not pulling from the Hub. Decide hosting before Phase 6.

---

## Phase 7 — Thai / SET *(deferred — after the Yahoo phases)*

Same corpus and scripts, `market='TH'`. Before extending, **measure the current failure rate** —
this is cheap and can be done during any earlier phase, since two concrete defects are already
confirmed in `analyzer/sentiment.py`:

> [!bug] Only the first 10 Thai headlines are ever translated
> `sentiment.py:125` — `thai_indices = [... if a.get("lang") == "th"][:10]`
> Thai fetchers routinely return more than 10. Every headline past the cap goes to FinBERT **as
> raw Thai**. FinBERT is English-only, so Thai text tokenises to near-total `[UNK]` and the
> model returns a confident, meaningless label that is then weighted into the verdict.

> [!bug] Translation failures are silent
> `sentiment.py:115-116` — `translate_if_needed` returns the **original Thai** on any exception.
> Indistinguishable downstream from a successful translation. A rate-limited or offline
> `deep_translator` degrades to the bug above with no signal anywhere.

**Measurement tasks:**
- Add `translated: bool` to each article dict so the untranslated rate is observable.
- Report, over a SET50 sweep: articles per Thai ticker, % past the `[:10]` cap, % where
  translation raised, and the resulting share of Thai headlines scored as raw Thai.
- Sample ~100 translated headlines and rate translation quality by hand.
- Compare FinBERT macro-F1 on translated-Thai vs native-English using the same rubric.

**Then decide** between: raising/removing the cap and making failures loud; or dropping the
translate-then-score pipeline for **WangchanBERTa** (Thai-native, already floated as future work
in [[v3_plan]]). That decision needs the numbers above — do not pre-commit.

Note the corpus is currently almost entirely US: only 3 Thai tickers have ever been analysed
(`AOT.BK`, `PTT.BK`, `CPALL.BK`, one signal each). Thai rows must be collected before anything
here can be evaluated.

---

## Risks

- **Label noise beats model choice.** Inconsistent human labelling produces a model that
  confidently reproduces the inconsistency. Write the rubric down *before* labelling, especially
  the hard case: *"is this bullish for the stock, or merely positive-sounding news?"*
  (e.g. "Company raises wages" — good news, bad for margins).
- **Gold-set contamination.** Any pre-labelled or auto-labelled row leaking into the test set
  invalidates every number in this plan.
- **Neutral skew.** 56% neutral today. Report macro-F1 only; accuracy will flatter a bad model.
- **Phase 2 may make Phase 6 unnecessary.** That is a *good* outcome — a free filter beating a
  fine-tune is a win. Measure before assuming the model is the problem.

## Success criteria

1. A frozen, human-labelled gold set and a recorded baseline for stock FinBERT.
2. Measured relevance-filter impact, reported separately from any model change.
3. ≥2,000 reviewed rows, all three classes represented.
4. A fine-tuned model beating baseline macro-F1 on the frozen set — or a written decision that
   it does not, and why.
5. A measured Thai failure rate, and a decision on translate-vs-WangchanBERTa backed by it.

---

## Appendix A — Labelling rubric (DRAFT — revise before use)

> [!danger] This is a draft. Revise it yourself before labelling anything.
> Sections marked **⚖️ YOUR CALL** are decisions Claude guessed at. Settle each one explicitly.

### A.1 The question every label answers

> **Reading only this headline, at the moment it was published — does it imply the price of
> `ticker_queried` goes up, down, or neither, over the next few days?**

Three rules that make labels reproducible:

1. **Headline text only.** Do not open the article. The model only ever sees the headline
   (`sentiment.py` scores `a["headline"]`, nothing else). If the direction is only knowable from
   the body, the correct label is what the *headline alone* supports.
2. **No hindsight.** Do not check what the stock actually did. You are labelling the signal the
   headline carries, not the outcome. (If you want outcome labels, that is the forward-return
   weak-supervision column in Phase 4 — a *different* column, never this one.)
3. **Relative to the ticker, not to the world.** Perspective is `ticker_queried`. For macro rows
   from `fetch_market_news()` (no ticker), perspective is **the broad US equity market**.

### A.2 Three labels

| Label | Means |
|---|---|
| **bullish** | A reader would expect this to push the price **up** |
| **bearish** | A reader would expect this to push the price **down** |
| **neutral** | Genuinely no directional implication, or so evenly balanced there is no net |

Mild counts. "Modestly positive" is **bullish**, not neutral — do not reserve the directional
labels for dramatic language, or the model learns to key on intensity words.

### A.3 Two extra flags — keep junk out of `neutral`

`neutral` must mean *"news with no direction"*. It must **not** become a bin for irrelevance and
junk, or the model learns three unrelated things under one label. Add two booleans:

| Flag | False when |
|---|---|
| `label_ticker` | The headline is not about `ticker_queried` (about a competitor, or unrelated) |
| `label_usable` | It is not news at all — forum stubs, pure clickbait, listicles resolving nothing |

Rows with either flag false are **excluded from direction training**, not labelled neutral.

### A.4 Decision procedure

```
1. Is this news at all?              no  → label_usable = false, stop
2. Is it about ticker_queried?       no  → label_ticker = false, stop
3. Does it assert something          no  → neutral
   directional about the company?
4. Which way for the SHARE PRICE?        → bullish / bearish
   (not "is this nice news")
5. Both directions, no net?              → neutral
```

Step 4 is the one that separates a good labeller from a bad one. *Good for the world* ≠ *good
for the stock*: **"Company raises wages 20%"** is good news and **bearish** (margin pressure).

### A.5 Hard cases — worked, using real headlines from your corpus

| Headline (real, from `signals.db`) | Label | Why |
|---|---|---|
| `Apple's iPhone 18 Price Hike Is Bullish` | **bullish** | States the thesis outright |
| `Bristol Myers boosts AI capacity with expanded use of Nvidia systems` | **bullish** (NVDA) | Concrete demand for NVDA product |
| `I Am Buying The AI Boom Without The Bubble Risk: Long Micron, Short Nvidia` | **bearish** (NVDA) | Explicitly short NVDA. FinBERT called this *neutral* — a headline whose direction is carried by "Short", not by tone |
| `Nvidia RTX Super refresh delayed due to high memory prices benefits Micron` | **bearish** (NVDA) | Same headline is **bullish** for MU. Pure perspective case |
| `Stocks Pressured by Signs of Resurgent Inflation` | **bearish** (macro) | Broad-market perspective |
| `Money Concepts Capital Corp Cuts Position in NVIDIA Corporation $NVDA` | ⚖️ **YOUR CALL** | One small fund's 13F. Directional in form, immaterial in substance. These are *frequent* in this feed — pick one rule and apply it always |
| `Invesco QQQ Stock Holdings Reduced by Virtus Wealth Solutions LLC` | ⚖️ same rule as above | |
| `Dow Runs 590 Points To New High But Meta, Chip, Optical Stocks Slammed` | `label_ticker=false` (AAPL) | Never mentions Apple. Was fetched for AAPL and scored **bullish** — exactly the 28% noise |
| `A Median Earner Needs $803 Monthly for 30 Years to Hit $1 Million` | `label_usable=false` | Personal finance, not market news |
| `BTC/USD (BTCUSD) Stock Forum and Discussion` | `label_usable=false` | Not an article |
| `5 "Magnificent Seven" Stocks I'm Buying and 2 That I'm Selling` | `label_usable=false` | Listicle; which is which is unresolvable from the headline |
| `Should You Buy Micron Stock While It's Below $1,000?` | **neutral** | A question asserts nothing |
| `Apple vs. Nvidia: Which Is the Better Megacap Stock to Buy?` | **neutral** | Comparative question, no claim |
| `Why Apple Is Tying Its AI Comeback to Devices, Services, and Siri` | **neutral** | Explanatory. "Comeback" is framing, not a claim of movement |
| `EU keen on investment, seeks regulatory reforms` (PTT.BK) | `label_ticker=false` | Generic macro, not about PTT |

### A.6 ⚖️ YOUR CALL — settle these before labelling

1. **Pure price reports.** `Dow Jones Futures: S&P 500 Regains 50-Day As Sandisk, Micron Soar`.
   Draft says: **neutral** — it reports a move that already happened and carries no new
   information about what happens next. Defensible alternative: **bullish**, because momentum is
   itself a signal and it is how most public sentiment datasets label it. Pick one; it affects a
   large share of this feed.
2. **13F / position-change filings.** Draft says: treat as **neutral** unless the position is
   large or the holder is notable — they are mechanical disclosures, and this feed is full of
   them. Alternative: label them directionally and let weighting handle materiality.
3. **Horizon.** Draft says **days to weeks**, matching how the app is used. Widen or narrow it,
   but write it down — "bullish long-term, bearish short-term" headlines are common.
4. **Analyst actions.** Draft says upgrades/PT-raises are **bullish**, downgrades **bearish**,
   *initiations* neutral. Confirm.
5. **Hedged language.** `could`, `may`, `is poised to`. Draft says label the direction the
   headline is arguing for. Alternative: treat speculation as neutral.

### A.7 Consistency check before you scale

Label **50 rows, set them aside for a day, label the same 50 again blind, and compare.** Your
self-agreement is the ceiling on what any model trained on this data can achieve. Below ~85%,
the rubric is still too vague — fix it before labelling the other 1,950.

Keep a running `rubric-decisions.md` of judgement calls made mid-labelling, and re-apply new
rules to rows already done. The same rubric text becomes the LLM pre-labelling prompt in
Phase 4, so ambiguity here costs twice.

---

## Related notes
- 🏠 [[Trade Advisor — Home]] · 🗺️ [[Roadmap]]
- 🗂️ [[plan-21-7-26]] — sibling backlog; the threshold-calibration item there is the same class
  of "never validated against outcomes" gap
- 📊 [[v3_plan]] — where WangchanBERTa was first floated
- 🐍 [[Backend]] — [[sentiment.py]] · [[news.py]] · [[ranking.py]] · [[models.py]]

## Implemented by
- Not started. Planned new files: `backend/data/relevance.py`, `scripts/export_corpus.py`,
  `scripts/evaluate.py`, `scripts/prelabel.py`, `scripts/export_for_review.py`,
  `scripts/import_reviewed.py`, `scripts/finetune.py`.
  Planned edits: `db/models.py` (`HeadlineSample`), `ranking.py` (persist fetched articles),
  `news.py` (relevance tag), `sentiment.py` (translation cap + `translated` flag + model path
  override).
