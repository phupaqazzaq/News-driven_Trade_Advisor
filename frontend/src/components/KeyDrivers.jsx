const SENT_STYLE = {
  bullish: { color: '#A7F070' },
  bearish: { color: '#B13E53' },
  neutral: { color: '#FFCD75' },
}

const IMPACT_STYLE = {
  HIGH:   { color: '#B13E53' },
  MEDIUM: { color: '#FFCD75' },
  LOW:    { color: 'var(--px-dim)' },
}

function timeAgo(hours) {
  if (hours == null) return ''
  if (hours < 1)  return `${Math.round(hours * 60)}m ago`
  if (hours < 48) return `${Math.round(hours)}h ago`
  return `${Math.round(hours / 24)}d ago`
}

export default function KeyDrivers({ articles }) {
  const drivers = (articles ?? []).slice(0, 5)
  if (!drivers.length) return null

  return (
    <div className="pixel-box p-4 md:p-5" style={{ background: 'var(--px-surface)' }}>
      <h3 className="font-pixel text-[9px] mb-4" style={{ color: 'var(--px-text)' }}>KEY DRIVERS</h3>

      <div className="space-y-2.5">
        {drivers.map((a, i) => {
          const imp  = IMPACT_STYLE[a.impact_weight] ?? IMPACT_STYLE.LOW
          const sent = SENT_STYLE[a.sentiment] ?? SENT_STYLE.neutral
          return (
            <div key={i} className="p-3" style={{ background: 'var(--px-bg)', border: '2px solid var(--px-border)' }}>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-base" style={{ color: 'var(--px-muted)' }}>{a.source}</span>
                <span className="text-base" style={{ color: 'var(--px-dim)' }}>{timeAgo(a.hours_ago)}</span>
              </div>

              {a.url ? (
                <a href={a.url} target="_blank" rel="noopener noreferrer"
                   className="text-base leading-snug line-clamp-2 block mb-2 transition-none"
                   style={{ color: 'var(--px-text)' }}
                   onMouseEnter={e => e.target.style.color = 'var(--px-cyan)'}
                   onMouseLeave={e => e.target.style.color = 'var(--px-text)'}>
                  {a.headline}
                </a>
              ) : (
                <p className="text-base leading-snug line-clamp-2 mb-2" style={{ color: 'var(--px-text)' }}>{a.headline}</p>
              )}

              <div className="flex items-center gap-2">
                <span className="font-pixel text-[7px] px-1.5 py-1" style={{ color: imp.color, border: `2px solid ${imp.color}` }}>
                  {a.impact_weight}
                </span>
                <span className="font-pixel text-[7px] px-1.5 py-1 uppercase" style={{ color: sent.color, border: `2px solid ${sent.color}` }}>
                  {a.sentiment}
                </span>
                <span className="text-base ml-auto" style={{ color: 'var(--px-dim)' }}>{Math.round(a.confidence * 100)}%</span>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
