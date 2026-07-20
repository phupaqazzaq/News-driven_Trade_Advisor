---
aliases:
  - Assets
  - Design Draft
  - Visual Design
tags:
  - project/trade-advisor
  - design
  - assets
status: active
updated: 2026-07-03
---

# 🎨 Assets & Design

Visual assets and styling for the app. Hub back to [[Trade Advisor — Home]] · code in [[Codebase Map]].

## 🖼️ Background — [[bg.jpg]]
The full-viewport background photo, faded to 65% opacity behind the dashboard.
Served from `frontend/public/bg.jpg`, preloaded in `index.html`, rendered by [[ImageBackground.jsx]].

![[bg.jpg]]

## 🌌 Fallback background
Pixel-art night scene drawn as inline SVG by [[TerrariaBackground.jsx]] (kept as a fallback layer).

## 🧷 Brand & icons
- [[favicon.svg]] — browser-tab favicon (`frontend/public/favicon.svg`)
- [[icons.svg]] — sprite sheet of UI icons (`frontend/public/icons.svg`)
- [[hero.png]] — hero image asset (`frontend/src/assets/hero.png`)

![[favicon.svg]] ![[icons.svg]] ![[hero.png]]

## ⚛️ Scaffold leftovers — [[react.svg]] · [[vite.svg]]
Default Vite/React starter art, kept only as scaffolding:

![[react.svg]] ![[vite.svg]]

## 🎛️ Styles
- [[index.css]] — Tailwind base + all keyframe animations (coin spin, candle grow, view slides, verdict glow)
- [[App.css]] — component-level overrides

## Where the look is defined
The verdict-glow signature, OLED palette, Inter + Fira Code type, and responsive
breakpoints live in the components — see [[VerdictCard.jsx]], [[IndicatorPanel.jsx]],
[[App.jsx]] and the design history in `CLAUDE.md`.

---

## Related notes
- 🏠 [[Trade Advisor — Home]] · 🧩 [[Codebase Map]]

#project/trade-advisor #design
