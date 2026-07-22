import { useState } from 'react'

const MINT  = [5, 255, 161]
const CYAN  = [1, 205, 254]
const RED   = [255, 53, 94]
const IDLE  = [120, 88, 158]
const WHITE = [255, 255, 255]

const SIZE      = 184   // container box
const RADIUS    = 54    // where bars start
const BAR_W     = 3
const BAR_MIN   = 11
const BAR_RANGE = 21
const NUM_BARS  = 56

const mix  = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t))
const rgba = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`

// Deterministic per-bar motion so the ring dances like an EQ instead of pulsing as
// one block. Same trick as the horizon bars in App.jsx's MiamiBackground.
const BARS = Array.from({ length: NUM_BARS }, (_, i) => ({
  len:   BAR_MIN + ((i * 11) % BAR_RANGE),
  dur:   0.7 + ((i * 7) % 10) * 0.11,
  delay: ((i * 13) % 9) * 0.13,
}))

function moodLabel(ratio) {
  if (ratio >= 0.6) return 'Euphoric'
  if (ratio >= 0.4) return 'Cautiously mixed'
  return 'Fearful'
}

// Colour stops sit at the *centre* of each sentiment zone, and every bar lerps
// between its two neighbouring stops. A wider zone therefore holds its pure colour
// across more of the ring (so proportions still read) but the transitions are
// gradual — no hard mint|cyan|red seams, which is what made the old conic ring
// look like a pie chart.
function zoneStops(bullEnd, neutEnd) {
  const stops = []
  if (bullEnd > 0)           stops.push({ at: bullEnd / 2,           color: MINT })
  if (neutEnd - bullEnd > 0) stops.push({ at: (bullEnd + neutEnd) / 2, color: CYAN })
  if (1 - neutEnd > 0)       stops.push({ at: (neutEnd + 1) / 2,     color: RED  })
  return stops
}

function sampleRing(stops, t) {
  if (stops.length === 0) return IDLE
  if (stops.length === 1) return stops[0].color

  let i = -1
  for (let k = 0; k < stops.length; k++) if (stops[k].at <= t) i = k

  const prev = i === -1 ? stops[stops.length - 1] : stops[i]
  const next = i === -1 ? stops[0] : stops[(i + 1) % stops.length]

  let span = next.at - prev.at
  if (span <= 0) span += 1
  let into = t - prev.at
  if (into < 0) into += 1

  return mix(prev.color, next.color, into / span)
}

export default function MoodRing({ bullish = 0, bearish = 0, neutral = 0, total = 0, topDrivers = [] }) {
  const [open, setOpen] = useState(false)

  const idle        = total === 0
  const directional = bullish + bearish
  const ratio       = directional > 0 ? bullish / directional : 0.5
  const color       = idle ? IDLE : directional === 0 ? CYAN : mix(RED, MINT, ratio)

  // Lifted toward white so the numerals and label stay legible — the raw sentiment
  // hue is mid-tone and disappears against the dark disc.
  const textColor = mix(color, WHITE, 0.42)

  const pct   = idle ? null : Math.round(ratio * 100)
  const label = idle ? 'Reading the market…' : moodLabel(ratio)

  const bullEnd = total > 0 ? bullish / total : 0
  const neutEnd = total > 0 ? (bullish + neutral) / total : 0
  const stops   = idle ? [] : zoneStops(bullEnd, neutEnd)

  const drivers = topDrivers.slice(0, 2)

  return (
    <div className="relative flex flex-col items-center gap-2 shrink-0">
      <button
        type="button"
        aria-expanded={open}
        aria-label={idle ? 'Market mood loading' : `Market mood: ${label}, ${pct} out of 100`}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onClick={() => setOpen(o => !o)}
        className="relative cursor-pointer outline-none"
        style={{ width: SIZE, height: SIZE }}
      >
        {/* Radial EQ — one rotated wrapper per bar, inner element does the dancing so
            the rotation transform isn't clobbered by the animation. */}
        {BARS.map((b, i) => {
          const t   = i / NUM_BARS
          const c   = idle ? IDLE : sampleRing(stops, t)
          const lit = idle ? 0.28 : 0.95
          return (
            <div
              key={i}
              className="absolute"
              style={{
                left: '50%', top: '50%',
                width: BAR_W, height: b.len,
                marginLeft: -BAR_W / 2,
                transformOrigin: '50% 0%',
                transform: `rotate(${t * 360}deg) translateY(${RADIUS}px)`,
              }}
            >
              <div
                style={{
                  width: '100%', height: '100%',
                  borderRadius: BAR_W,
                  background: `linear-gradient(180deg, ${rgba(c, lit)}, ${rgba(c, lit * 0.35)})`,
                  boxShadow: idle ? 'none' : `0 0 7px ${rgba(c, 0.85)}`,
                  transformOrigin: '50% 0%',
                  animation: `eqBar ${b.dur}s ease-in-out ${b.delay}s infinite alternate`,
                }}
              />
            </div>
          )
        })}

        {/* Core */}
        <div
          className="absolute rounded-full flex flex-col items-center justify-center"
          style={{
            inset: SIZE / 2 - RADIUS + 6,
            background: `radial-gradient(circle at 50% 36%, ${rgba(color, 0.22)} 0%, rgba(16,0,34,0.95) 60%, rgba(10,0,20,0.99) 100%)`,
            border: `1px solid ${rgba(color, 0.35)}`,
            boxShadow: `inset 0 0 26px ${rgba(color, 0.18)}`,
          }}
        >
          <span
            className="font-mono font-bold text-4xl leading-none text-white"
            style={{ textShadow: `0 0 18px ${rgba(color, 0.95)}, 0 0 40px ${rgba(color, 0.6)}` }}
          >
            {pct ?? '—'}
          </span>
          <span
            className="text-[9px] font-bold uppercase tracking-[0.3em] mt-1.5"
            style={{ color: rgba(textColor, 0.75) }}
          >
            mood
          </span>
        </div>
      </button>

      <div className="text-center">
        <p
          className="font-extrabold italic uppercase tracking-[0.14em] text-lg leading-tight"
          style={{
            color: rgba(textColor),
            textShadow: `0 0 14px ${rgba(color, 0.95)}, 0 0 34px ${rgba(color, 0.5)}`,
          }}
        >
          {label}
        </p>
        {!idle && drivers.length > 0 && (
          <p className="text-[10px] mt-1.5 font-semibold" style={{ color: 'rgba(214,190,255,0.8)' }}>
            <span className="md:hidden">tap for what's driving it</span>
            <span className="hidden md:inline">hover for what's driving it</span>
          </p>
        )}
      </div>

      {open && !idle && drivers.length > 0 && (
        <div
          className="absolute left-1/2 -translate-x-1/2 z-20 w-64 p-3 rounded-xl animate-fade text-left"
          style={{
            top: SIZE + 62,
            background: 'rgba(19,0,40,0.97)',
            border: `1px solid ${rgba(color, 0.45)}`,
            boxShadow: `0 8px 32px rgba(0,0,0,0.55), 0 0 22px ${rgba(color, 0.2)}`,
          }}
        >
          <p
            className="text-[9px] font-bold uppercase tracking-[0.22em] mb-2"
            style={{ color: rgba(textColor, 0.9) }}
          >
            driving the mood
          </p>
          <div className="space-y-2.5">
            {drivers.map((a, i) => (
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
