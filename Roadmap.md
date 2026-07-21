---
aliases:
  - Roadmap
  - Plans
tags:
  - project/trade-advisor
  - moc
  - roadmap
status: active
updated: 2026-07-03
---

# 🗺️ Roadmap

Version plans and the performance analysis, in build order. Parent: [[Trade Advisor — Home]].

```mermaid
graph LR
    V1["🗺️ V1"] --> V2["🇹🇭 V2"] --> V3["📊 V3"]
    PERF["⚡ Efficiency"] -.-> V1
    V3 -.-> BACKLOG["🗂️ Backlog 7/21"]
    V3 -.-> FLASHY["⚔️ Battle + Mood Ring"]
    click V1 "PLAN.md"
    click V2 "plan/v2_plan.md"
    click V3 "plan/v3_plan.md"
    click PERF "inefficient-part.md"
    click BACKLOG "plan/plan-21-7-26.md"
    click FLASHY "plan/implementation-plan_21-7-26.md"
```

## Plans
- 🗺️ [[PLAN]] — **V1**: engine, API, frontend, deploy (shipped)
- 🇹🇭 [[v2_plan]] — **V2**: Thai SET market support (shipped)
- 📊 [[v3_plan]] — **V3**: daily rankings + analyst intelligence (shipped)
- ⚡ [[inefficient-part]] — pipeline bottleneck analysis (all fixed)
- 🗂️ [[plan-21-7-26]] — backlog: social sentiment, risk score, backtest (not started, not flashy — deprioritized)
- ⚔️ [[implementation-plan_21-7-26]] — **V4**: Ticker Battle Mode + Market Mood Ring (shipped)

---

## Related notes
- 🏠 [[Trade Advisor — Home]] · 🧩 [[Codebase Map]]

#project/trade-advisor #roadmap
