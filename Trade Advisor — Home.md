---
aliases:
  - Trade Advisor MOC
  - Home
  - Project Map
tags:
  - project/trade-advisor
  - moc
status: active
updated: 2026-07-03
---

# 🏠 Trade Advisor — Home

> [!abstract] What this is
> A Python app that advises **when to trade/invest** in a given asset (stocks, ETFs, crypto).
> Enter a ticker → get a **BUY / WAIT / SELL** verdict with a confidence score, an indicator
> breakdown, and a cited news reference panel showing every article that shaped the decision.

**Live app:** https://trade-advisor-production-d49d.up.railway.app

---

## 🗺️ Map of notes

Two hubs branch off Home: **[[Roadmap]]** (the plans) and **[[Codebase Map]]** (the code).

| Hub | What it covers | Branches into |
|---|---|---|
| [[Roadmap\|🗺️ Roadmap]] | Version plans V1→V3 + performance analysis | [[PLAN\|V1]] · [[v2_plan\|V2]] · [[v3_plan\|V3]] · [[inefficient-part\|⚡]] |
| [[Codebase Map\|🧩 Codebase Map]] | Every source file, by area | [[Backend\|🐍]] · [[Frontend\|🖥️]] · [[Assets & Design\|🎨]] · [[Deploy\|🚢]] · [[Docs\|📄]] |

> [!tip] New here? Read in order: [[PLAN]] → [[v2_plan]] → [[v3_plan]], with [[inefficient-part]] alongside.

### 📋 Live status board

> [!info]- Needs the **Dataview** community plugin
> Settings → Community plugins → Browse → *Dataview* → Install & Enable.
> Without it, the static table above still works; the ones below just show as code.

```dataview
TABLE WITHOUT ID file.link AS "Note", version AS "Ver", status AS "Status", created AS "Created"
FROM #project/trade-advisor
WHERE version
SORT version ASC
```

```dataview
TABLE WITHOUT ID file.link AS "Note", status AS "Status"
FROM #project/trade-advisor
WHERE !version AND file.name != this.file.name
```

---

## 🧭 Version journey

```mermaid
graph LR
    V1["🗺️ V1<br/>US stocks + verdict engine"] --> V2["🇹🇭 V2<br/>Thai SET support"]
    V2 --> V3["📊 V3<br/>Rankings + Analyst"]
    PERF["⚡ Efficiency pass<br/>ThreadPoolExecutor + batched FinBERT"] -.speeds up.-> V1
    PERF -.speeds up.-> V3
    click V1 "PLAN.md"
    click V2 "plan/v2_plan.md"
    click V3 "plan/v3_plan.md"
    click PERF "inefficient-part.md"
```

---

## ⚙️ How the engine decides

The verdict is a weighted score from three pillars:

```mermaid
graph TD
    T["📈 Technical — 60%<br/>7 indicators (RSI, MACD, SMA, ADX...)"] --> C{Composite score}
    S["📰 Sentiment — 25%<br/>FinBERT / VADER on news"] --> C
    M["🌐 Macro — 15%<br/>VIX / yields / index trend"] --> C
    C -->|">= 0.62"| BUY["✅ BUY"]
    C -->|">= 0.42"| WAIT["⏳ WAIT"]
    C -->|"< 0.42"| SELL["🚫 SELL / AVOID"]
```

| Pillar | Weight | Module |
|---|---|---|
| Technical analysis | 60% | `analyzer/technical.py` |
| News sentiment | 25% | `analyzer/sentiment.py` |
| Macro context | 15% | `analyzer/macro.py` |

---

## 🚀 Quick reference

```bash
# CLI
python3 run.py SPY          # any ticker: AAPL, BTC-USD, PTT.BK ...

# Full stack
python3 -m uvicorn backend.main:app --port 8000 --reload   # backend
cd frontend && npm run dev                                 # frontend → localhost:5173
```

- **Engineering notes / build details:** see `CLAUDE.md` (project source of truth)
- **Markets supported:** 🇺🇸 US · 🇹🇭 Thai SET

---

## 🌱 Ideas parked for later
- Portfolio tracker (aggregate signal health across holdings) — see [[v3_plan]]
- Screener by verdict + analyst rating + upside %
- WangchanBERTa Thai sentiment (replace translation) — see [[v2_plan]]
- SGX / HKEx market support (same pattern as V2)

#project/trade-advisor #moc
