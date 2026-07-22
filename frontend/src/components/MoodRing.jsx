import { useState, useRef } from 'react'

const MINT  = [5, 255, 161]
const CYAN  = [1, 205, 254]
const RED   = [255, 53, 94]
const IDLE  = [120, 88, 158]
const WHITE = [255, 255, 255]

const SIZE   = 192   // container box
const CORE_R = 44    // radius of the solid centre disc
const GAP    = 0.028 // blank turn between bands, ~10° — this is what separates them

// Six tightly-spaced shells of fine dots. Counts fall off outward while the shells
// stay close together, so the field reads as one dense cloud radiating off the core
// rather than a few countable rings.
const SHELLS = [
  { count: 70, radius: 52, size: 2.6, alpha: 1.00, base: 3.2 },
  { count: 64, radius: 59, size: 2.3, alpha: 0.86, base: 3.7 },
  { count: 56, radius: 66, size: 2.0, alpha: 0.68, base: 4.2 },
  { count: 48, radius: 73, size: 1.8, alpha: 0.50, base: 4.8 },
  { count: 40, radius: 80, size: 1.6, alpha: 0.34, base: 5.4 },
  { count: 32, radius: 87, size: 1.4, alpha: 0.20, base: 6.0 },
]

const ZONES = [
  { key: 'bullish', color: MINT, label: 'bullish' },
  { key: 'neutral', color: CYAN, label: 'neutral' },
  { key: 'bearish', color: RED,  label: 'bearish' },
]

const mix  = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t))
const rgba = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`

// Keep these short — the readout is nowrap inside a fixed-width column, so a long
// label would spill past the card rather than wrap.
function moodLabel(ratio) {
  if (ratio >= 0.6) return 'Euphoric'
  if (ratio >= 0.4) return 'Mixed'
  return 'Fearful'
}

// Each sentiment gets one contiguous band sized to its share, with a blank gap
// between bands. Solid colour per band — no interpolation — so the three
// proportions read as three distinct arcs rather than one blended gradient.
function buildBands(counts, total) {
  const present = ZONES.map(z => ({ ...z, count: counts[z.key] })).filter(z => z.count > 0)
  if (!present.length || total <= 0) return []

  const gap   = present.length > 1 ? GAP : 0
  const avail = 1 - gap * present.length
  let cursor  = gap / 2

  return present.map(z => {
    const span = (z.count / total) * avail
    const band = { ...z, start: cursor, span }
    cursor += span + gap
    return band
  })
}

// t is in turns, 0 = top, increasing clockwise — matching the dots' CSS
// `rotate(t*360deg) translateY(-r)`.
const polar = (cx, cy, r, t) => [
  cx + r * Math.sin(t * 2 * Math.PI),
  cy - r * Math.cos(t * 2 * Math.PI),
]

function donutSector(cx, cy, rInner, rOuter, start, span) {
  const end   = start + span
  const large = span > 0.5 ? 1 : 0
  const [x0, y0] = polar(cx, cy, rOuter, start)
  const [x1, y1] = polar(cx, cy, rOuter, end)
  const [x2, y2] = polar(cx, cy, rInner, end)
  const [x3, y3] = polar(cx, cy, rInner, start)
  return `M${x0},${y0} A${rOuter},${rOuter} 0 ${large} 1 ${x1},${y1} `
       + `L${x2},${y2} A${rInner},${rInner} 0 ${large} 0 ${x3},${y3} Z`
}

export default function MoodRing({
  bullish = 0, bearish = 0, neutral = 0, total = 0,
  topDrivers = [], drivers = {},
}) {
  const [hovered, setHovered] = useState(null)   // 'bullish' | 'neutral' | 'bearish' | 'core' | null

  // A touch fires an emulated mouseenter/click right after pointerdown, which would
  // immediately undo the tap's toggle. Ignore mouse handlers briefly after a real
  // touch so tap-to-open (and tap-again-to-close) behaves on phones.
  const touchedAt  = useRef(0)
  const touchEcho  = () => Date.now() - touchedAt.current < 700
  const toggle     = (key) => setHovered(h => (h === key ? null : key))
  const pointerOps = (key) => ({
    onPointerDown: (e) => {
      if (e.pointerType === 'mouse') return
      touchedAt.current = Date.now()
      toggle(key)
    },
    onMouseEnter: () => { if (!touchEcho()) setHovered(key) },
    onMouseLeave: () => { if (!touchEcho()) setHovered(null) },
    onFocus:      () => { if (!touchEcho()) setHovered(key) },
    onBlur:       () => { if (!touchEcho()) setHovered(null) },
  })

  const idle        = total === 0
  const directional = bullish + bearish
  const ratio       = directional > 0 ? bullish / directional : 0.5
  const moodColor   = idle ? IDLE : directional === 0 ? CYAN : mix(RED, MINT, ratio)

  const bands  = idle ? [] : buildBands({ bullish, neutral, bearish }, total)
  const active = bands.find(b => b.key === hovered) ?? null

  // Colour of the readout: a hovered band owns the palette, otherwise the overall mood.
  const color     = active ? active.color : moodColor
  const textColor = mix(color, WHITE, 0.42)

  const pct   = idle ? null : Math.round(ratio * 100)
  const label = idle ? 'Reading the market…' : moodLabel(ratio)

  const panelDrivers = active
    ? (drivers[active.key] ?? []).slice(0, 2)
    : hovered === 'core' ? topDrivers.slice(0, 2) : []

  const panelTitle = active ? `top ${active.label} stories` : 'driving the mood'

  const cx = SIZE / 2
  const cy = SIZE / 2

  return (
    // Width is pinned to the orb so swapping the readout text ("Fearful" →
    // "28% bearish") can't resize this column and reflow the mood bar beside it.
    <div className="relative flex flex-col items-center gap-1 shrink-0"
         style={{ width: SIZE, '--panel-top': `${SIZE + 62}px` }}>
      <div className="relative" style={{ width: SIZE, height: SIZE }}>

        {/* Aura dots, grouped into bands */}
        {bands.length === 0 && idle && SHELLS.map((shell, s) =>
          Array.from({ length: shell.count }, (_, i) => {
            const t = (i + s * 0.4) / shell.count
            return <Dot key={`i${s}-${i}`} t={t} shell={shell} i={i} s={s} color={IDLE} alpha={0.3} muted />
          })
        )}

        {bands.map(band => SHELLS.map((shell, s) => {
          const n = Math.max(1, Math.round(band.span * shell.count))
          return Array.from({ length: n }, (_, i) => {
            // Golden-ratio offset per shell, wrapped inside the band. Without it every
            // shell starts at the same angle and the dots line up into radial spokes.
            const t = band.start + (((i + 0.5) / n + s * 0.618) % 1) * band.span
            // Only a band selection dims its siblings — hovering the core is a
            // whole-market view and must leave every band lit.
            const dim = active && active.key !== band.key
            return (
              <Dot key={`${band.key}-${s}-${i}`} t={t} shell={shell} i={i} s={s}
                   color={band.color} alpha={shell.alpha} dimmed={dim} />
            )
          })
        }))}

        {/* Soft haze so the dots read as an aura rather than a dotted outline */}
        <div
          className="absolute rounded-full pointer-events-none"
          style={{
            inset: SIZE / 2 - 92,
            background: `radial-gradient(circle, ${rgba(color, idle ? 0.05 : 0.18)} 28%, transparent 70%)`,
            filter: 'blur(14px)',
          }}
        />

        {/* Core — hover for the overall drivers */}
        <button
          type="button"
          {...pointerOps('core')}
          aria-label={idle ? 'Market mood loading' : `Market mood: ${label}, ${pct} out of 100`}
          className="animate-core-breathe absolute rounded-full flex flex-col items-center justify-center cursor-pointer outline-none"
          style={{
            inset: SIZE / 2 - CORE_R,
            background: `radial-gradient(circle at 50% 36%, ${rgba(color, 0.24)} 0%, rgba(16,0,34,0.95) 60%, rgba(10,0,20,0.99) 100%)`,
            border: `1px solid ${rgba(color, 0.4)}`,
            boxShadow: `inset 0 0 26px ${rgba(color, 0.2)}, 0 0 30px ${rgba(color, 0.22)}`,
          }}
        >
          <span
            className="font-mono font-bold text-4xl leading-none text-white"
            style={{ textShadow: `0 0 18px ${rgba(color, 0.95)}, 0 0 40px ${rgba(color, 0.6)}` }}
          >
            {active ? active.count : pct ?? '—'}
          </span>
          <span
            className="text-[9px] font-bold uppercase tracking-[0.3em] mt-1.5"
            style={{ color: rgba(textColor, 0.8) }}
          >
            {active ? active.label : 'mood'}
          </span>
        </button>

        {/* Invisible hit areas over each band. The svg itself is transparent to the
            pointer so the core underneath stays hoverable. */}
        <svg width={SIZE} height={SIZE} className="absolute inset-0"
             style={{ pointerEvents: 'none', overflow: 'visible' }}>
          {bands.map(band => (
            <path
              key={band.key}
              d={donutSector(cx, cy, CORE_R + 3, 95, band.start, band.span)}
              fill="transparent"
              tabIndex={0}
              role="button"
              aria-label={`${band.count} ${band.label} stories`}
              style={{ pointerEvents: 'auto', cursor: 'pointer', outline: 'none' }}
              {...pointerOps(band.key)}
            />
          ))}
        </svg>
      </div>

      <div className="text-center w-full">
        <p
          className="font-extrabold italic uppercase tracking-[0.14em] text-lg leading-tight whitespace-nowrap"
          style={{
            color: rgba(textColor),
            textShadow: `0 0 14px ${rgba(color, 0.95)}, 0 0 34px ${rgba(color, 0.5)}`,
          }}
        >
          {active ? `${Math.round((active.count / total) * 100)}% ${active.label}` : label}
        </p>
        {!idle && (
          <p className="text-[10px] mt-1.5 font-semibold" style={{ color: 'rgba(214,190,255,0.8)' }}>
            <span className="md:hidden">tap a band for its headlines</span>
            <span className="hidden md:inline">hover a band for its headlines</span>
          </p>
        )}
      </div>

      {panelDrivers.length > 0 && (
        // Below the orb on mobile; beside it on md+, where the card is wide but often
        // short (landscape phones) — placed below there it rendered past the fold.
        <div
          className="absolute z-20 w-64 p-3 rounded-xl animate-fade text-left
                     left-1/2 -translate-x-1/2 top-[var(--panel-top)]
                     md:left-auto md:translate-x-0 md:right-full md:mr-5
                     md:top-1/2 md:-translate-y-1/2"
          style={{
            background: 'rgba(19,0,40,0.97)',
            border: `1px solid ${rgba(color, 0.45)}`,
            boxShadow: `0 8px 32px rgba(0,0,0,0.55), 0 0 22px ${rgba(color, 0.2)}`,
          }}
        >
          <p className="text-[9px] font-bold uppercase tracking-[0.22em] mb-2"
             style={{ color: rgba(textColor, 0.9) }}>
            {panelTitle}
          </p>
          <div className="space-y-2.5">
            {panelDrivers.map((a, i) => (
              <div key={i}>
                <p className="text-xs leading-snug line-clamp-2" style={{ color: 'rgba(240,228,255,0.92)' }}>
                  {a.headline}
                </p>
                <span className="text-[10px] font-semibold" style={{ color: 'rgba(1,205,254,0.85)' }}>
                  {a.source}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

// Wrapper holds the radial placement so the inner element's scale/opacity
// animation can't clobber the rotate/translate.
function Dot({ t, shell, i, s, color, alpha, dimmed, muted }) {
  const radius = shell.radius + (((i * 7 + s * 3) % 7) - 3) * 0.7
  const size   = shell.size * (0.75 + ((i * 5) % 6) * 0.1)
  const dur    = shell.base + ((i * 11) % 13) * 0.14
  // Each shell lags the one inside it, so the breath reads as a pulse radiating
  // outward from the core; the per-dot jitter keeps it an aura, not a ripple.
  const delay  = s * 0.24 + ((i * 13) % 11) * 0.1

  return (
    <div
      className="absolute"
      style={{
        left: '50%', top: '50%',
        width: size, height: size,
        marginLeft: -size / 2, marginTop: -size / 2,
        transform: `rotate(${t * 360}deg) translateY(${-radius}px)`,
        opacity: dimmed ? 0.22 : 1,
        transition: 'opacity 220ms ease',
      }}
    >
      <div
        className="animate-aura-dot w-full h-full rounded-full"
        style={{
          background: rgba(color, alpha),
          boxShadow: muted ? 'none' : `0 0 ${size * 4.5}px ${rgba(color, 0.95)}`,
          animationDuration: `${dur}s`,
          animationDelay: `${delay}s`,
        }}
      />
    </div>
  )
}
