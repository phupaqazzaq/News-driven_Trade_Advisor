---
aliases:
  - Implementation Plan 2026-07-21
  - Battle Mode
  - Market Mood Ring
tags:
  - project/trade-advisor
  - doc/roadmap
  - feature/battle-mode
  - feature/mood-ring
version: v4-flashy
status: complete
created: 2026-07-21
updated: 2026-07-21
---

> [!success] Status — shipped 2026-07-21
> All three steps built and verified in a real browser. See **Build notes** at the bottom for
> what changed during implementation.

> [!note] Filename note
> Requested as `implementation-plan_21/7/26` — `/` isn't valid in a filename, saved as
> `implementation-plan_21-7-26.md`.

> [!success] Checkpoint
> Current state committed as `before implementation-plan_21/7/26` (branch `fable_vaporwave`)
> before any of this is built.

> [!warning] Revision 2 — first draft was verified against the codebase and corrected
> Four errors found and fixed: (1) the "frontend-only" claim was false — Battle Mode needs a
> backend one-liner first, see **Step 0**; (2) `Promise.all` contradicted the plan's own error
> requirement; (3) the cited glow CSS classes don't exist under this theme; (4) the `NAV_ORDER`
> edit site was missed. Details in **Appendix: what changed and why**.

# Implementation Plan — Ticker Battle Mode + Market Mood Ring (2026-07-21)

*Created: 2026-07-21*

Two flashy, click-and-enjoy features picked from the [[Roadmap|competitor-trend brainstorm]] —
explicitly **not** refinements ([[plan-21-7-26|sentiment/risk/backtest backlog]] is separate
and deprioritized). Goal: portfolio demo value.

Theme: current branch is `fable_vaporwave` (pink `#FF71CE`, purple `rgba(185,103,255,*)`,
cyan `#01CDFE`, mint `#05FFA1`, red `#FF355E`, `vice-card` surface class, `font-script`
headings). ⚠️ [[CLAUDE.md]] documents an older OLED/"uipro" skin — **its color and CSS-class
names are stale, do not copy them into new components.** Read `index.css` and
[[VerdictCard.jsx]] for the real tokens.

---

## Step 0 — Backend prerequisite (required before Battle Mode)

**Battle Mode is the first feature in this app that issues two concurrent `/analyze` requests.
That is a new failure mode, not a no-op.**

`_load_finbert()` (`backend/analyzer/sentiment.py:18-33`) mutates module-level globals
(`_finbert_loaded`, `_tokenizer`, `_model`, `_label_map`) with **no thread lock**, and is called
lazily per request from `score_headline` / `score_articles` (`sentiment.py:87,137`).
`backend/ranking.py:16-20` documents this exact hazard and works around it by pre-loading on the
main thread before fanning out to 10 workers.

`backend/main.py`'s `lifespan` only calls `init_db()` and `scheduler.start()` — it does **not**
preload FinBERT. Today the race is latent because [[App.jsx]]'s `analyze()` (`App.jsx:257`)
only ever has one request in flight. Battle Mode makes two-in-flight the *normal* path, so on a
cold server both requests can see `_finbert_loaded == False` and both call `from_pretrained()`.

**The cold-server case is exactly the demo case** — first battle after a deploy/restart.

**Fix (pick one, both small):**
- Preferred: call `_load_finbert()` in the `lifespan` startup in `backend/main.py:142-149`,
  mirroring what `ranking.py` already does. Costs a few seconds of startup, removes the race
  everywhere, and makes the first user-facing analysis faster too.
- Alternative: wrap the body of `_load_finbert()` in a `threading.Lock`. More correct in
  general, slightly more invasive to a file this plan otherwise doesn't touch.

Do this **before** Battle Mode. The Mood Ring does not need it.

---

## 1. Market Mood Ring *(build first)*

**One-liner:** a large glowing orb on the landing page that breathes and shifts color with
overall market sentiment — a "Fear & Greed"-style ambient centerpiece.

### Data
Genuinely no backend work. [[MarketNewsFeed.jsx]] already fetches `getMarketNews()`
(`api.js:33` → `/news/market`) and derives the counts at `MarketNewsFeed.jsx:96-98`. The orb
consumes those same numbers — **not** a second fetch.

### New file
- `frontend/src/components/MoodRing.jsx` — presentational only. Props:
  `{ bullish, bearish, neutral, total, topDrivers }`. It does **no** data fetching of its own;
  `MarketNewsFeed` already holds the articles and passes down what's needed.

### Integration
- Render inside the greeting card at `MarketNewsFeed.jsx:101-127`, **alongside** the existing
  thin mood bar (`MarketNewsFeed.jsx:111-126`), not replacing it — orb is the glanceable hero,
  bar stays the precise breakdown. Nothing regresses if the orb underwhelms on first pass.
- ⚠️ Visibility constraint: `MarketNewsFeed` only renders at `App.jsx:371` under
  `{!result && !loading && !error && ...}`. **The orb is landing-state-only** and vanishes as
  soon as the user analyzes a ticker. That is the correct behavior for an ambient centerpiece,
  but it means the demo script must show it *before* typing a ticker.

### Visual design
- Circular `radial-gradient` orb, ~120–160px. Hue interpolated between mint `#05FFA1`
  (bullish) and red `#FF355E` (bearish) off `bullish / (bullish + bearish)`. Neutral articles
  don't shift hue, only dilute saturation.
- Breathing pulse: reuse `.animate-sun-pulse` (`index.css:121`, `sunPulse` keyframe at
  `index.css:79-82`) at a slower duration rather than authoring a new keyframe — keeps the
  animation vocabulary consistent with the Miami background. If a bespoke feel is wanted, the
  `neonBreathe` keyframe (`index.css:100-103`, uses `currentColor` in a `drop-shadow`) is the
  better base since it inherits the orb's computed color automatically.
- Mood label under the orb (pick one label per band — no slashes, these are the final strings):
  - ratio `>= 0.6` → **"Euphoric"**
  - `0.4 – 0.6` → **"Cautiously mixed"**
  - `< 0.4` → **"Fearful"**
- **Interaction:** hover (desktop) / tap (mobile) expands a small panel naming the top 1–2
  articles driving the mood — filter the already-held `articles` for
  `impact_weight === 'HIGH'`, take top 2 by `confidence`. Compute in `MarketNewsFeed` and pass
  as `topDrivers` so `MoodRing` stays presentational.

### Edge cases
- `total === 0` (loading, or fetch failed at `MarketNewsFeed.jsx:92`'s silent `.catch(() => {})`)
  → dim idle state; guard the ratio (`total > 0 ? bullish / total : 0.5`) so it never divides
  by zero.
- All-neutral day → neutral cyan `#01CDFE` (the neutral color already used at
  `MarketNewsFeed.jsx:7`), not stuck at green or red.

### Out of scope for v1
- Historical mood trend line — would need server-side persistence of `/news/market` scores over
  time, a real backend change. Cut.

---

## 2. Ticker Battle Mode *(build second — needs Step 0)*

**One-liner:** pick two tickers, watch an animated head-to-head duel, a winner is crowned.

### Data
Two calls to the existing `api.analyze` ([[api.js|api.js:3]]). ⚠️ Use **`Promise.allSettled`,
not `Promise.all`** — `Promise.all` rejects on the first rejection, so one bad ticker would
destroy the other side's perfectly good result, which is the opposite of the required behavior
below:

```js
const [a, b] = await Promise.allSettled([api.analyze(tickerA), api.analyze(tickerB)])
// a.status === 'fulfilled' ? a.value : a.reason  — handle each side independently
```

Winner is decided on `composite_score` (exposed at `backend/main.py:75`, rounded to 4dp).
Tie to 2dp → "Draw".

Server-side `/analyze` is cached 5 minutes (`main.py:189-193`), so a repeated battle returns
instantly — worth knowing when rehearsing a demo.

### New file
- `frontend/src/components/BattleMode.jsx` — inputs, fight animation, result.

### App.jsx edit sites — **four**, not three
| # | Line | Change |
|---|---|---|
| 1 | `App.jsx:193` | `const NAV_ORDER = { analysis: 0, rankings: 1 }` → add `battle: 2`. **Easy to miss.** `NAV_ORDER` drives the slide direction at `App.jsx:254`; an absent key yields `undefined`, and `undefined > 0` is `false`, so the view would silently always slide from the left. |
| 2 | `App.jsx:223` | `view` state gains a third value `'battle'`. |
| 3 | `App.jsx:304` | Desktop nav array — add `{ id: 'battle', label: 'Battle' }`. |
| 4 | `App.jsx:378-397` | Mobile bottom nav is `grid-cols-3` (Analysis / Rankings / Watchlist) → `grid-cols-4`; add a swords-style inline SVG following the existing `IconChart` / `IconBars` / `IconStar` pattern in the same file. |

Plus the render branch alongside `{view === 'rankings' && …}` / `{view === 'analysis' && …}`
at `App.jsx:331-333`.

⚠️ `BattleMode` must call `api.analyze` **directly** and hold its own local state. Do *not*
route it through App's `analyze()` wrapper (`App.jsx:257`) — that one force-switches
`setView('analysis')` (`App.jsx:260`) and would kick the user out of Battle view mid-battle.

### Component behavior
1. **Setup:** two ticker inputs with a "vs" divider. Reuse [[TickerSearch.jsx]]'s input
   styling (`TickerSearch.jsx:23-34`) but as a lighter two-slot variant — skip the US/TH tab
   picker and quick-pick chips for v1.
2. **Fight:** both requests fire together; light two-spinner loading state. Skip the 6-stage
   `LOADING_STEPS` rotation (`App.jsx:15-22`) — that's paced for a single 5–7s analysis, too
   slow for a duel.
3. **Reveal:** animate each side's bar from 0 to its `confidence_pct` over ~900ms
   (`transition: width`), staggered ~150ms between sides so it reads as a race.
   **Reuse [[VerdictCard.jsx]]'s `VERDICT_STYLES` map (`VerdictCard.jsx:6-22`)** — it already
   maps each verdict string to `accent`, `glowClass`, `icon`, `badgeStyle`, and `cardGlow`.
   Recommend extracting it to a shared module (e.g. `frontend/src/verdictStyles.js`) and
   importing it in both files rather than duplicating the literal.
   ⚠️ The real glow classes are `.glow-mint` / `.glow-cyan` / `.glow-red` / `.glow-pink` /
   `.glow-purple` (`index.css:61-65`). There is **no** `.glow-green` or `.glow-amber` under this
   theme — those names come from CLAUDE.md's stale OLED docs.
4. **Winner:** scale-pulse + glow flourish on the higher `composite_score` side, then
   "`{TICKER} wins`" (or "Draw"). New `@keyframes` in `index.css` following the existing
   `beatRing` / `badgeBreathe` pattern (`index.css:106-118`).
   Note `index.css:172-177` has a `prefers-reduced-motion` block that disables the existing
   animations — **add the new keyframes to that block too**, or the flourish will ignore the
   accessibility preference the rest of the app honors.
5. **Edge cases:**
   - One ticker invalid → inline error under *that side only*, other side still renders its
     result. This is the whole reason for `allSettled`. Error text via
     `err.response?.data?.detail`, matching `App.jsx:268`.
   - Same ticker both sides → allowed, resolves to "Draw". No special-casing needed.
   - US vs Thai ticker → both render; check the `MarketBadge` chips and `฿`/`$` currency
     symbols (`VerdictCard.jsx:48`) don't collide visually side by side.

### Out of scope for v1
- No persistence / battle history table — every battle is ephemeral.
- No best-of-N or tournament bracket — one-shot head-to-head.

---

## Build order

0. **Step 0** — FinBERT preload in `main.py` lifespan. Prerequisite for Battle Mode only.
1. **Mood Ring** — one new presentational component, one integration point, data already
   fetched. Good warm-up on the vaporwave animation vocabulary.
2. **Battle Mode** — four `App.jsx` edit sites plus the shared `VERDICT_STYLES` extraction.
   Highest integration risk, do it last.

## Manual test plan
Per the [[CLAUDE.md]] convention of verifying UI changes in a real browser, not just by types.

- **Step 0:** restart the server, immediately fire two concurrent `/analyze` calls
  (`curl … & curl … &`) and confirm no traceback and both return 200 — this is the race the
  preload fixes, and it is only reproducible cold.
- **Mood Ring:** load the landing page with real `/news/market` data → color and label match the
  actual bullish/bearish ratio; hover/tap reveals top drivers; throttle the network to see the
  idle state; confirm it disappears once a ticker is analyzed (expected).
- **Battle Mode:** valid vs valid; valid vs invalid (**error must be isolated to one side** —
  this is the `allSettled` regression test); same ticker twice (Draw); US vs Thai ticker.
  Re-run the same pair within 5 min to confirm the cache path still renders correctly
  (`cached: true` in both payloads).
- **Both:** iPhone 15 Plus width and desktop. The mobile nav `grid-cols-3` → `grid-cols-4`
  change is the most likely layout regression — check the labels don't wrap at 430px.
- **Reduced motion:** toggle the OS setting and confirm the winner flourish and orb pulse both
  respect it.

---

## Appendix: what changed and why (revision 1 → 2)

Revision 1 was drafted without verifying its claims against the files it cited. Verification
found:

1. **"Frontend-only, no backend changes" — false.** Missed that Battle Mode is the app's first
   source of concurrent `/analyze` calls, and that `_load_finbert()` is unlocked
   (`sentiment.py:18-33`) with the hazard already documented in `ranking.py:16-20`. Added as
   **Step 0**.
2. **`Promise.all` contradicted its own spec.** Rev 1 gave a `Promise.all` snippet *and*
   required that one bad ticker not block the other side — mutually exclusive. Now
   `Promise.allSettled`.
3. **Cited CSS classes that don't exist.** Rev 1 said reuse `.glow-green` / `.glow-amber` /
   `.glow-red`; actual classes are `.glow-mint` / `.glow-cyan` / `.glow-red` (`index.css:61-65`).
   Rev 1 even flagged CLAUDE.md as documenting a stale theme, then copied stale names from it.
   Also redirected to the better reuse target, `VERDICT_STYLES` (`VerdictCard.jsx:6-22`).
4. **Missed `NAV_ORDER` (`App.jsx:193`).** Rev 1 listed three App.jsx edit sites; there are
   four. Omitting it is a silent animation bug, not a crash — the worst kind to debug later.

Also added: the landing-state-only visibility constraint on the Mood Ring, the
`prefers-reduced-motion` block, the "don't reuse App's `analyze()` wrapper" warning, and
committed to single mood-label strings instead of `A / B` alternatives.

---

## Related notes
- 🏠 [[Trade Advisor — Home]] — project map
- 🗺️ [[Roadmap]] — where this sits relative to shipped V1–V3
- 🗂️ [[plan-21-7-26]] — the deprioritized refinement backlog, scoped the same day
- 🧩 [[Frontend]] — component hub this adds two nodes to
- ⚙️ [[Backend]] — Step 0 touches [[main.py]] / [[sentiment.py]]

## Build notes — what changed during implementation

Three things the plan didn't anticipate, all found by screenshotting the running app rather
than by reading the code:

1. **The mood orb's numeral was unreadable.** Rendering it in the sentiment hue put a mid-tone
   color on a dark disc. Changed to a white numeral with a colored halo.
2. **The neutral-wash rule was wrong and got dropped.** The plan said neutral articles should
   wash the hue toward cyan. In practice RGB-mixing rose into cyan desaturates to blue-grey, so
   a mostly-neutral day rendered the label "Fearful" in a calm blue — a visual contradiction.
   The ring's cyan arc already states the neutral share literally, so tinting the hue with it
   was redundant as well as ugly. Hue is now purely the bull/bear ratio; only a day with zero
   directional articles reads cyan.
3. **A pre-existing currency bug surfaced.** `VerdictCard` fell back to the raw ISO code for any
   non-THB currency, so US prices rendered as `USD326.59`. Copying that logic into `BattleMode`
   would have duplicated the bug, so it was extracted and fixed in a shared `format.js`
   (`$` / `฿` / `€` / `£` / `¥`, code as fallback). Fixes both screens.

Also: loser-card opacity raised 0.62 → 0.72 for legibility, and the orb's hint copy switches
between "tap" and "hover" by breakpoint.

## Verification performed
- Two concurrent `/analyze?force=true` → `200` / `200` in 3.2s each, with distinct non-default
  sentiment scores (0.4052 / 0.4599) and 29 / 27 articles — Step 0's race guard holds.
- Playwright at 1440×1000 and 430×932: orb renders and its hover panel lists the top HIGH-impact
  headlines; battle resolves to "AAPL WINS"; **error isolation confirmed** — `AAPL` vs
  `ZZZZNOTAREALTICKER` still renders AAPL's full card beside the error card, which is the
  `allSettled` regression test.
- `prefers-reduced-motion: reduce` → orb computes `animation-name: none`.
- `npm run build` clean; no console or network errors on load.

## Implemented by
- New: [[MoodRing.jsx]] · [[BattleMode.jsx]] · [[verdictStyles.js]] · [[format.js]]
- Edited: [[main.py]] (FinBERT preload) · [[App.jsx]] (4 sites) · [[MarketNewsFeed.jsx]] ·
  [[VerdictCard.jsx]] · [[index.css]]
- File index → [[Frontend]] · [[Codebase Map]]
