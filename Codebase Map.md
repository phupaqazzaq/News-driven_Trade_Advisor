---
aliases:
  - Code Map
  - Architecture Map
tags:
  - project/trade-advisor
  - moc
  - code
status: active
updated: 2026-07-03
---

# 🧩 Codebase Map

The project splits into two halves plus shared assets. Each hub below links every file to its function.
Hub back to [[Trade Advisor — Home]].

```mermaid
graph TD
    CM["🧩 Codebase Map"] --> BE["🐍 Backend"]
    CM --> FE["🖥️ Frontend"]
    CM --> AD["🎨 Assets & Design"]
    CM --> DP["🚢 Deploy"]
    CM --> DC["📄 Docs"]
    BE --> ENG["Signal engine"]
    BE --> DATA["Data layer"]
    BE --> DB["Persistence & jobs"]
    FE --> COMP["15 components"]
    FE --> CFG["Vite · Tailwind config"]
    click BE "Backend.md"
    click FE "Frontend.md"
    click AD "Assets & Design.md"
    click DP "Deploy.md"
    click DC "Docs.md"
```

## 🌳 The five hubs
- 🐍 **[[Backend]]** — Python signal engine + FastAPI server (`run.py`, `backend/`)
- 🖥️ **[[Frontend]]** — React + Vite + Tailwind dashboard (`frontend/`)
- 🎨 **[[Assets & Design]]** — background, icons, styles
- 🚢 **[[Deploy]]** — Dockerfile, docker-compose, Railway, start script
- 📄 **[[Docs]]** — CLAUDE, READMEs, skill definitions

> [!info]- Why these files show in the graph
> **Settings → Files & Links → Detect all file extensions** makes `.py` / `.jsx` clickable nodes.
> `node_modules/`, `dist/`, `__pycache__`, `__init__.py`, `package-lock.json`, `signals.db` are excluded.

---

## Related notes
- 🏠 [[Trade Advisor — Home]] · 🗺️ [[Roadmap]]
- 🐍 [[Backend]] · 🖥️ [[Frontend]] · 🎨 [[Assets & Design]] · 🚢 [[Deploy]] · 📄 [[Docs]]

#project/trade-advisor #code
