import { useState } from 'react'

const MINT  = [5, 255, 161]
const CYAN  = [1, 205, 254]
const RED   = [255, 53, 94]
const IDLE  = [120, 88, 158]
const WHITE = [255, 255, 255]

const SIZE   = 178   // container box; outermost dots reach ~86 from centre
const CORE_R = 44    // radius of the solid centre disc

const mix  = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t))
const rgba = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`

// Three concentric shells of dots — dense and bright near the core, sparser and
// fainter further out, which is what gives the halo its aura falloff rather than
// reading as three separate rings.
const SHELLS = [
  { count: 40, radius: 55, size: 4.4, alpha: 1.00, base: 3.6 },
  { count: 30, radius: 67, size: 3.2, alpha: 0.72, base: 4.6 },
  { count: 22, radius: 78, size: 2.5, alpha: 0.46, base: 5.6 },
]

// Deterministic jitter so the aura looks organic rather than like graph paper, and
// so each dot breathes on its own clock instead of the whole ring pulsing at once.
const DOTS = SHELLS.flatMap((shell, s) =>
  Array.from({ length: shell.count }, (_, i) => {
    const t = (i + (s * 0.37)) / shell.count       // phase-offset each shell
    return {
      t: t % 1,
      radius: shell.radius + (((i * 7 + s * 3) % 7) - 3) * 0.9,
      size:   shell.size * (0.8 + ((i * 5) % 5) * 0.1),
      alpha:  shell.alpha,
      dur:    shell.base + ((i * 11) % 13) * 0.16,
      delay:  ((i * 13 + s * 5) % 17) * 0.21,
    }
  })
)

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
    <div className="relative flex flex-col items-center gap-1 shrink-0">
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
        {/* Aura — the outer wrapper holds the radial placement so the dot's own
            scale animation can't clobber the rotate/translate. */}
        {DOTS.map((d, i) => {
          const c = idle ? IDLE : sampleRing(stops, d.t)
          return (
            <div
              key={i}
              className="absolute"
              style={{
                left: '50%', top: '50%',
                width: d.size, height: d.size,
                marginLeft: -d.size / 2, marginTop: -d.size / 2,
                transform: `rotate(${d.t * 360}deg) translateY(${-d.radius}px)`,
              }}
            >
              <div
                className="animate-aura-dot w-full h-full rounded-full"
                style={{
                  background: rgba(c, idle ? 0.3 : d.alpha),
                  boxShadow: idle ? 'none' : `0 0 ${d.size * 3}px ${rgba(c, 0.9)}`,
                  animationDuration: `${d.dur}s`,
                  animationDelay: `${d.delay}s`,
                }}
              />
            </div>
          )
        })}

        {/* Soft inner haze so the dots read as one aura, not a dotted outline */}
        <div
          className="absolute rounded-full pointer-events-none"
          style={{
            inset: SIZE / 2 - 84,
            background: `radial-gradient(circle, ${rgba(color, idle ? 0.05 : 0.16)} 30%, transparent 68%)`,
            filter: 'blur(12px)',
          }}
        />

        {/* Core */}
        <div
          className="animate-core-breathe absolute rounded-full flex flex-col items-center justify-center"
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
