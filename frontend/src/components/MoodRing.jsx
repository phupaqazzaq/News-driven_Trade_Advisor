import { useState } from 'react'

const MINT = [5, 255, 161]
const CYAN = [1, 205, 254]
const RED  = [255, 53, 94]
const IDLE = [120, 88, 158]

const SIZE = 140

const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t))
const rgba = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`

function moodLabel(ratio) {
  if (ratio >= 0.6) return 'Euphoric'
  if (ratio >= 0.4) return 'Cautiously mixed'
  return 'Fearful'
}

export default function MoodRing({ bullish = 0, bearish = 0, neutral = 0, total = 0, topDrivers = [] }) {
  const [open, setOpen] = useState(false)

  const idle        = total === 0
  const directional = bullish + bearish
  const ratio       = directional > 0 ? bullish / directional : 0.5

  // Hue is purely the bull/bear split. Washing it toward cyan by the neutral share
  // was tried and dropped: RGB-mixing rose into cyan just desaturates to blue-grey,
  // so "Fearful" rendered in a calm blue. The neutral proportion is already stated
  // literally by the ring's cyan arc, so tinting the hue with it was redundant too.
  // Only a day with no directional articles at all reads as cyan.
  const color = idle ? IDLE : directional === 0 ? CYAN : mix(RED, MINT, ratio)

  const pct   = idle ? null : Math.round(ratio * 100)
  const label = idle ? 'Reading the market…' : moodLabel(ratio)

  const bullEnd = total > 0 ? (bullish / total) * 100 : 0
  const neutEnd = total > 0 ? ((bullish + neutral) / total) * 100 : 0

  const ring = idle
    ? `conic-gradient(from -90deg, ${rgba(IDLE, 0.35)} 0 100%)`
    : `conic-gradient(from -90deg,
        ${rgba(MINT)} 0 ${bullEnd}%,
        ${rgba(CYAN)} ${bullEnd}% ${neutEnd}%,
        ${rgba(RED)}  ${neutEnd}% 100%)`

  const drivers = topDrivers.slice(0, 2)

  return (
    <div className="relative flex flex-col items-center gap-3 shrink-0">
      <button
        type="button"
        aria-expanded={open}
        aria-label={idle ? 'Market mood loading' : `Market mood: ${label}, ${pct} out of 100`}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onClick={() => setOpen(o => !o)}
        className="animate-mood-breathe relative rounded-full cursor-pointer outline-none"
        style={{ width: SIZE, height: SIZE, color: rgba(color), background: ring }}
      >
        {/* Inner disc — punches the conic gradient into a ring */}
        <div
          className="absolute rounded-full flex flex-col items-center justify-center"
          style={{
            inset: 11,
            background: `radial-gradient(circle at 50% 38%, ${rgba(color, 0.28)} 0%, rgba(19,0,40,0.94) 62%, rgba(13,0,21,0.98) 100%)`,
            border: `1px solid ${rgba(color, 0.3)}`,
          }}
        >
          {/* White numeral, colored halo — the hue-tinted numeral was unreadable
              against the dark disc once the gradient washed it toward cyan. */}
          <span
            className="font-mono font-bold text-3xl leading-none text-white"
            style={{ textShadow: `0 0 20px ${rgba(color, 0.95)}, 0 0 44px ${rgba(color, 0.55)}` }}
          >
            {pct ?? '—'}
          </span>
          <span
            className="text-[9px] font-bold uppercase tracking-[0.24em] mt-1.5"
            style={{ color: 'rgba(185,103,255,0.5)' }}
          >
            mood
          </span>
        </div>
      </button>

      <div className="text-center">
        <p
          className="text-sm font-bold uppercase tracking-[0.18em]"
          style={{ color: rgba(color), textShadow: `0 0 14px ${rgba(color, 0.6)}` }}
        >
          {label}
        </p>
        {!idle && drivers.length > 0 && (
          <p className="text-[10px] mt-1" style={{ color: 'rgba(185,103,255,0.4)' }}>
            <span className="md:hidden">tap for what's driving it</span>
            <span className="hidden md:inline">hover for what's driving it</span>
          </p>
        )}
      </div>

      {open && !idle && drivers.length > 0 && (
        <div
          className="absolute left-1/2 -translate-x-1/2 z-20 w-64 p-3 rounded-xl animate-fade text-left"
          style={{
            top: SIZE + 58,
            background: 'rgba(19,0,40,0.97)',
            border: `1px solid ${rgba(color, 0.4)}`,
            boxShadow: `0 8px 32px rgba(0,0,0,0.5), 0 0 20px ${rgba(color, 0.15)}`,
          }}
        >
          <p
            className="text-[9px] font-bold uppercase tracking-[0.22em] mb-2"
            style={{ color: 'rgba(185,103,255,0.55)' }}
          >
            driving the mood
          </p>
          <div className="space-y-2">
            {drivers.map((a, i) => (
              <div key={i}>
                <p className="text-xs leading-snug line-clamp-2" style={{ color: 'rgba(232,213,255,0.85)' }}>
                  {a.headline}
                </p>
                <span className="text-[10px]" style={{ color: 'rgba(185,103,255,0.45)' }}>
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
