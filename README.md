# Trade Advisor

Enter a ticker → get a **BUY / WAIT / SELL** verdict with a confidence score, an indicator
breakdown, and a cited news reference panel showing every article that shaped the decision.
Supports 🇺🇸 US markets and 🇹🇭 Thai SET.

**Live:** https://trade-advisor-production-d49d.up.railway.app

## How it decides

A weighted score from three pillars → verdict:

| Pillar | Weight |
|---|---|
| Technical analysis (7 indicators) | 60% |
| News sentiment (FinBERT) | 25% |
| Macro context (VIX / yields / index trend) | 15% |

`score ≥ 0.62` → BUY  ·  `≥ 0.42` → WAIT  ·  `< 0.42` → SELL / AVOID

## Run

```bash
# CLI
python3 run.py SPY                                          # any ticker: AAPL, BTC-USD, PTT.BK ...

# Full stack
python3 -m uvicorn backend.main:app --port 8000 --reload   # backend
cd frontend && npm run dev                                 # frontend → localhost:5173
```

## Docs

- **[Trade Advisor — Home](Trade%20Advisor%20—%20Home.md)** — project map (open in Obsidian)
- **CLAUDE.md** — full architecture, build history, and conventions (source of truth)
- Plans: [PLAN.md](PLAN.md) (V1) · [plan/v2_plan.md](plan/v2_plan.md) (Thai) · [plan/v3_plan.md](plan/v3_plan.md) (rankings)
