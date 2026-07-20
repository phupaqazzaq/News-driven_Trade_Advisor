# Trade Advisor — Frontend

React + Vite + TailwindCSS dashboard for the Trade Advisor app. Talks to the FastAPI
backend and renders the BUY / WAIT / SELL verdict, price chart, indicators, analyst
panel, rankings leaderboard, and cited news references.

## Run it

```bash
npm install
npm run dev        # → http://localhost:5173 (proxies /analyze, /chart, etc. to :8000)
```

The backend must be running on port 8000 (`python3 -m uvicorn backend.main:app --port 8000 --reload`).

## Where things live

```
src/
├── App.jsx          # layout, state, Analysis / Rankings / Watchlist nav
├── api.js           # every backend call (axios)
├── index.css        # Tailwind base + animations
└── components/      # VerdictCard, PriceChart, IndicatorPanel, AnalystPanel,
                     # RankingsPage, MarketNewsFeed, WatchlistPanel, ...
```

For the full component map and design history, see `../CLAUDE.md`.
