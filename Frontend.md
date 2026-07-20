---
aliases:
  - Frontend
  - React Dashboard
tags:
  - project/trade-advisor
  - moc
  - code
  - frontend
status: active
updated: 2026-07-03
---

# 🖥️ Frontend

React + Vite + Tailwind dashboard. Parent: [[Codebase Map]] · siblings: [[Backend]] · [[Assets & Design]].

## ▶️ Entry points
- [[main.jsx]] — React root; mounts [[App.jsx]]
- [[index.html]] — HTML shell (preloads `bg.jpg`, loads fonts, mounts React)
- [[App.jsx]] — layout, state, Analysis / Rankings / Watchlist nav
- [[api.js]] — every backend call (axios)

## 🧩 Components — `frontend/src/components/`
- [[VerdictCard.jsx]] — BUY/WAIT/SELL badge + score bars + glow
- [[MarketBadge.jsx]] — 🇺🇸/🇹🇭 market chip · [[RankBadge.jsx]] — #N ▲ rank chip
- [[PriceChart.jsx]] — Recharts close / SMA50 / SMA200, period selector
- [[IndicatorPanel.jsx]] — 7 indicator votes (neutral = amber)
- [[AnalystPanel.jsx]] — consensus dots, 12-month target range, growth estimates
- [[RankingsPage.jsx]] — leaderboard, US/TH tabs, ⟳ Run now
- [[MarketNewsFeed.jsx]] — landing greeting + market-mood bar + macro news cards
- [[KeyDrivers.jsx]] — top 5 articles that shaped the verdict
- [[NewsReferences.jsx]] — full article list, filter by sentiment
- [[WatchlistPanel.jsx]] — slide-in drawer, latest verdict per ticker
- [[TickerSearch.jsx]] — input + 🇺🇸/🇹🇭 market tabs
- [[ImageBackground.jsx]] · [[TerrariaBackground.jsx]] — background layers

## ⚙️ Build & config
- [[package.json]] — deps + npm scripts
- [[vite.config.js]] — Vite + dev proxy to `:8000`
- [[tailwind.config.js]] — Tailwind theme (Inter / Fira Code) · [[postcss.config.js]] · [[eslint.config.js]]

## 🎨 Styling & assets
- Fonts, colors, animations, background, icons → [[Assets & Design]]

---

## Related notes
- 🧩 [[Codebase Map]] · 🐍 [[Backend]] · 🏠 [[Trade Advisor — Home]]
- Plans: [[PLAN]] · [[v2_plan]] · [[v3_plan]]

#project/trade-advisor #frontend
