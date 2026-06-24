const B = 16 // one Terraria block in SVG units

// Deterministic star field — looks random, stays consistent
const STARS = Array.from({ length: 110 }, (_, i) => ({
  x: ((i * 197 + 37 * (i % 7) + 11 * (i % 13) + 59 * (i % 3)) % 1560) + 20,
  y: ((i * 113 + 23 * (i % 5) + 7  * (i % 11) + 41 * (i % 9)) % 590) + 8,
  size: i % 17 === 0 ? 4 : i % 7 === 0 ? 3 : 2,
  opacity: 0.22 + (i % 6) * 0.11,
}))

// Pixelated full moon (9×9 pixel grid)
const MOON_GRID = [
  [0,0,0,1,1,1,0,0,0],
  [0,0,1,1,1,1,1,0,0],
  [0,1,1,1,1,1,1,1,0],
  [1,1,1,1,1,1,1,1,1],
  [1,1,1,1,1,1,1,1,1],
  [1,1,1,1,1,1,1,1,1],
  [0,1,1,1,1,1,1,1,0],
  [0,0,1,1,1,1,1,0,0],
  [0,0,0,1,1,1,0,0,0],
]
const MOON_PX = 9   // each moon "pixel" = 9 SVG units
const MOON_X  = 1330
const MOON_Y  = 52

// Pixel cloud (row offsets, width in blocks)
const CLOUDS = [
  { x: 220,  y: 140, rows: [[2],[4],[5],[4],[2]] },
  { x: 720,  y: 200, rows: [[2],[3],[5],[3],[2]] },
  { x: 1150, y: 110, rows: [[1],[3],[4],[3],[1]] },
]

// Trees: center x, trunk height in blocks
const TREES = [
  { cx: 155,  trunk: 5 },
  { cx: 495,  trunk: 6 },
  { cx: 850,  trunk: 4 },
  { cx: 1200, trunk: 5 },
  { cx: 1490, trunk: 4 },
]
// Leaf silhouette: each entry = width in blocks per row, bottom→top
const LEAF_ROWS = [6, 6, 5, 5, 4, 3, 3, 1]

const GROUND_Y = 828  // y where the grass surface starts

export default function TerrariaBackground() {
  return (
    <div className="fixed inset-0 pointer-events-none select-none" style={{ zIndex: -11 }}>
      <svg
        viewBox="0 0 1600 900"
        preserveAspectRatio="xMidYMid slice"
        xmlns="http://www.w3.org/2000/svg"
        style={{ width: '100%', height: '100%', display: 'block' }}
      >
        <defs>
          {/* Night sky gradient */}
          <linearGradient id="tbSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%"   stopColor="#05081A"/>
            <stop offset="40%"  stopColor="#0A1230"/>
            <stop offset="80%"  stopColor="#0F1B42"/>
            <stop offset="100%" stopColor="#162050"/>
          </linearGradient>

          {/* Horizon glow */}
          <linearGradient id="tbHaze" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%"   stopColor="#1C3868" stopOpacity="0"/>
            <stop offset="100%" stopColor="#1C3868" stopOpacity="0.35"/>
          </linearGradient>

          {/* Moon glow radial */}
          <radialGradient id="tbMoonGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%"   stopColor="#FFF5B0" stopOpacity="0.18"/>
            <stop offset="100%" stopColor="#FFF5B0" stopOpacity="0"/>
          </radialGradient>

          {/* Ground grid */}
          <pattern id="tbGrid" x="0" y="0" width={B} height={B} patternUnits="userSpaceOnUse">
            <line x1="0" y1="0" x2={B} y2="0" stroke="rgba(0,0,0,0.28)" strokeWidth="1"/>
            <line x1="0" y1="0" x2="0" y2={B} stroke="rgba(0,0,0,0.28)" strokeWidth="1"/>
          </pattern>
        </defs>

        {/* ── Sky ── */}
        <rect width="1600" height="900" fill="url(#tbSky)"/>

        {/* ── Horizon haze ── */}
        <rect x="0" y={GROUND_Y - 90} width="1600" height="90" fill="url(#tbHaze)"/>

        {/* ── Stars ── */}
        {STARS.map((s, i) => (
          <rect key={i} x={s.x} y={s.y} width={s.size} height={s.size}
                fill="white" opacity={s.opacity}/>
        ))}

        {/* ── Pixel clouds (very dark, barely visible) ── */}
        {CLOUDS.map((c, ci) =>
          c.rows.map((row, ri) =>
            row.map((w, wi) => (
              <rect
                key={`c${ci}-${ri}-${wi}`}
                x={c.x + wi * w * B / 2 - w * B / 2}
                y={c.y + ri * B}
                width={w * B}
                height={B}
                fill="#1A2E5A"
                opacity={0.55}
              />
            ))
          )
        )}

        {/* ── Moon glow halo ── */}
        <ellipse cx={MOON_X + (MOON_PX * 9) / 2} cy={MOON_Y + (MOON_PX * 9) / 2}
                 rx={72} ry={72} fill="url(#tbMoonGlow)"/>

        {/* ── Pixelated moon ── */}
        {MOON_GRID.map((row, ri) =>
          row.map((cell, ci) =>
            cell ? (
              <rect
                key={`m${ri}-${ci}`}
                x={MOON_X + ci * MOON_PX}
                y={MOON_Y + ri * MOON_PX}
                width={MOON_PX}
                height={MOON_PX}
                fill="#FFF6C8"
                opacity={0.93}
              />
            ) : null
          )
        )}

        {/* ── Trees ── */}
        {TREES.map(({ cx, trunk }, ti) => {
          const trunkH   = trunk * B
          const trunkTop = GROUND_Y - trunkH
          return (
            <g key={ti}>
              {/* Trunk */}
              <rect x={cx - B / 2} y={trunkTop} width={B} height={trunkH} fill="#5C3E22"/>
              {/* Leaf rows: bottom = widest, shrinks toward top */}
              {LEAF_ROWS.map((w, ri) => {
                const leafW = w * B
                const leafY = trunkTop - (ri + 1) * B
                return (
                  <rect key={ri} x={cx - leafW / 2} y={leafY}
                        width={leafW} height={B} fill="#1A5410"/>
                )
              })}
              {/* Subtle lighter top edge on first leaf row */}
              <rect x={cx - 3 * B} y={trunkTop - B} width={6 * B} height={4}
                    fill="#245E15" opacity={0.6}/>
            </g>
          )
        })}

        {/* ── Ground ── */}
        {/* Grass surface */}
        <rect x="0" y={GROUND_Y}       width="1600" height={B}                    fill="#38871F"/>
        {/* Bright top strip on grass */}
        <rect x="0" y={GROUND_Y}       width="1600" height={4}                    fill="#4CAF2C"/>
        {/* Dirt rows */}
        <rect x="0" y={GROUND_Y + B}   width="1600" height={B}                    fill="#7A5230"/>
        <rect x="0" y={GROUND_Y + B*2} width="1600" height={B}                    fill="#6C4828"/>
        <rect x="0" y={GROUND_Y + B*3} width="1600" height={900 - GROUND_Y - B*3} fill="#5A3A1E"/>
        {/* Pixel grid overlay on ground */}
        <rect x="0" y={GROUND_Y} width="1600" height={900 - GROUND_Y} fill="url(#tbGrid)"/>

        {/* ── Global readability overlay ── */}
        <rect width="1600" height="900" fill="rgba(4, 7, 20, 0.52)"/>
      </svg>
    </div>
  )
}
