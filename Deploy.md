---
aliases:
  - Deploy
  - Infra
  - DevOps
tags:
  - project/trade-advisor
  - moc
  - deploy
status: active
updated: 2026-07-03
---

# 🚢 Deploy

Build + hosting for the whole stack. Parent: [[Codebase Map]] · builds [[Backend]] + [[Frontend]].

**Live URL:** https://trade-advisor-production-d49d.up.railway.app

## Files
- [[Dockerfile]] — multi-stage: Node builds React, Python runs backend + serves the static build
- [[docker-compose.yml]] — single-service stack with SQLite volume (PostgreSQL commented in)
- [[railway.toml]] — Railway build + deploy config (`builder = "dockerfile"`, health check `/health`)
- [[start.sh]] — container start script

## How to ship
```bash
git push origin main
railway up --detach --service trade-advisor
```

---

## Related notes
- 🧩 [[Codebase Map]] · 🐍 [[Backend]] · 🖥️ [[Frontend]] · 🏠 [[Trade Advisor — Home]]

#project/trade-advisor #deploy
