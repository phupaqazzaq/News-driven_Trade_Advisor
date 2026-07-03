# Trade Advisor — Fable UI Redesign (4 Themes)

## Project context
Trade Advisor is a dark fintech web app: enter a stock/crypto ticker → get a 
BUY / WAIT / SELL verdict with confidence score, 7 technical indicators, 
analyst consensus, news sentiment, macro context, a rankings leaderboard, 
and a watchlist drawer.

The current live version on `main` is the **Biomimetic / Organic 2.0** theme, 
built by Opus 4.8. Four aesthetic themes exist on their own branches (Opus's 
work). Your job is to reimagine all 4 of those aesthetics — improve on Opus's 
execution wherever it's weak, but stay true to each aesthetic's direction.

## Your task
For each of the 4 themes below, in order:
1. Check out the Opus branch (starting point)
2. Create a new `fable_*` branch from it
3. Run the ui-ux-pro-max search command to get design tokens
4. Rewrite ALL frontend files listed below from scratch using those tokens
5. Commit and push the branch
6. Report: signature element chosen, what you improved vs Opus

Do them one at a time, fully completing each before moving to the next.

## Constraints (apply to ALL 4 themes)
- Same features, same components, same API wiring — purely visual
- Pick exactly ONE signature element per theme and commit hard to it
- Do NOT stack multiple bold focal effects
- No new components, no new routes, no changes to App state or API calls
- No comments unless the WHY is non-obvious

## Files to rewrite for every theme (all of them, no exceptions)
- frontend/index.html
- tailwind.config.js
- frontend/src/index.css
- frontend/src/App.jsx
- frontend/src/api.js  ← only if URLs/structure need no change; skip if untouched
- frontend/src/components/TickerSearch.jsx
- frontend/src/components/VerdictCard.jsx
- frontend/src/components/MarketBadge.jsx
- frontend/src/components/RankBadge.jsx
- frontend/src/components/PriceChart.jsx
- frontend/src/components/IndicatorPanel.jsx
- frontend/src/components/AnalystPanel.jsx
- frontend/src/components/RankingsPage.jsx
- frontend/src/components/MarketNewsFeed.jsx
- frontend/src/components/KeyDrivers.jsx
- frontend/src/components/NewsReferences.jsx
- frontend/src/components/WatchlistPanel.jsx
- frontend/src/components/TerrariaBackground.jsx
- frontend/src/components/ImageBackground.jsx

---

## Theme 1 — Biomimetic / Organic 2.0

**Opus branch:** `biomimetic-organic`  
**Your branch:** `fable_biomimetic`

```bash
git checkout biomimetic-organic
git checkout -b fable_biomimetic
python3 .claude/skills/ui-ux-pro-max/scripts/search.py \
  "bioluminescent organic dark fintech trade advisor living breathing" \
  --design-system -p "Trade Advisor" --domain style,color,typography
```

**Aesthetic direction:**
Deep forest-abyss background (`#07110D` range); bioluminescent accent palette 
(chlorophyll-green = BUY, cyan = WAIT, cellular-pink = SELL); organic morphing 
blob background layer; breathing/pulsing verdict badge as the signature element; 
Lora serif + Raleway type pairing; `rounded-3xl` everywhere; feels like 
something alive.

**What Opus built — improve on this:**
Blob background + breathing verdict badge (signature). Lora/Raleway fonts. 
Bioluminescent color system. Organic corners throughout.

---

## Theme 2 — Pixel Art / Retro 8-bit

**Opus branch:** `pixel-retro`  
**Your branch:** `fable_pixel_retro`

```bash
git checkout pixel-retro
git checkout -b fable_pixel_retro
python3 .claude/skills/ui-ux-pro-max/scripts/search.py \
  "pixel art retro 8bit NES game dark fintech trade terminal" \
  --design-system -p "Trade Advisor" --domain style,color,typography
```

**Aesthetic direction:**
NES "Sweetie 16" palette on `#1A1C2C` OLED dark; Press Start 2P for headers, 
VT323 for body text; hard pixel-shadow borders with zero border-radius 
(signature); segmented LCD-style score bars; green/yellow/red traffic-light 
verdict colors; CRT scanline overlay; blinking cursor; 
`image-rendering: pixelated` on all pixel art elements; pixel starfield background.

**What Opus built — improve on this:**
Hard pixel-shadow borders (no border-radius) as signature. CRT scanlines overlay. 
Press Start 2P + VT323 fonts. Pixel starfield bg.

---

## Theme 3 — Vaporwave

**Opus branch:** `vaporwave-design`  
**Your branch:** `fable_vaporwave`

```bash
git checkout vaporwave-design
git checkout -b fable_vaporwave
python3 .claude/skills/ui-ux-pro-max/scripts/search.py \
  "vaporwave synthwave aesthetic dark pink cyan grid 80s retro fintech" \
  --design-system -p "Trade Advisor" --domain style,color,typography
```

**Aesthetic direction:**
Hot pink / electric cyan / mint on deep purple-black; perspective grid floor 
receding to horizon (signature); VHS scanline overlay; glitch text effects on 
hover; Press Start 2P + VT323; neon glow on verdict; feels like a Miami sunset 
over a trading terminal.

**What Opus built — improve on this:**
Perspective grid floor (signature). Pink/cyan/mint palette. VHS scanlines. 
Press Start 2P + VT323.

---

## Theme 4 — Swiss Modernism 2.0

**Opus branch:** `swiss-modern`  
**Your branch:** `fable_swiss`

```bash
git checkout swiss-modern
git checkout -b fable_swiss
python3 .claude/skills/ui-ux-pro-max/scripts/search.py \
  "swiss modernism bauhaus grid system typographic dark fintech minimal" \
  --design-system -p "Trade Advisor" --domain style,color,typography
```

**Aesthetic direction:**
Gold `#F59E0B` accent on `#0F172A` dark navy; strict 1px grid lines as the 
signature element (everything on the grid, lines visible as dividers); uppercase 
tracking-widest headers; zero border-radius; no glows, no blurs; pure 
typographic hierarchy carries all weight; Inter or Helvetica Neue; feels like 
a Bloomberg terminal designed by Josef Müller-Brockmann.

**What Opus built — improve on this:**
1px grid lines (signature). Gold accent on navy. Uppercase tracking-widest. 
No glow, no blur, no rounded corners.

---

## After all 4 themes are done

Report a summary table:
| Theme | Branch | Signature Element | Key improvement vs Opus |
|---|---|---|---|
| Biomimetic | fable_biomimetic | ... | ... |
| Pixel Art | fable_pixel_retro | ... | ... |
| Vaporwave | fable_vaporwave | ... | ... |
| Swiss | fable_swiss | ... | ... |

To go live with any theme:
```bash
git checkout main
git reset --hard fable_<theme>
git push origin main --force
railway up --detach --service trade-advisor
```
