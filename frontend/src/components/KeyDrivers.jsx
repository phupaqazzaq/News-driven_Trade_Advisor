const SENT_STYLE = {
  bullish: { color: '#05FFA1', border: 'rgba(5,255,161,0.4)',  bg: 'rgba(5,255,161,0.08)' },
  bearish: { color: '#FF355E', border: 'rgba(255,53,94,0.4)',  bg: 'rgba(255,53,94,0.08)' },
  neutral: { color: '#01CDFE', border: 'rgba(1,205,254,0.4)',  bg: 'rgba(1,205,254,0.08)' },
}

const IMPACT_STYLE = {
  HIGH:   { color: '#FF355E', bg: 'rgba(255,53,94,0.1)' },
  MEDIUM: { color: '#FF9E4F', bg: 'rgba(255,158,79,0.1)' },
  LOW:    { color: 'rgba(185,103,255,0.5)', bg: 'rgba(185,103,255,0.08)' },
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
    <div className="vice-card rounded-2xl p-4 md:p-5 h-full flex flex-col">
      <h3 className="vice-label mb-4">Key News Drivers</h3>

      <div className="space-y-2.5 flex-1 overflow-y-auto">
        {drivers.map((a, i) => {
          const imp  = IMPACT_STYLE[a.impact_weight] ?? IMPACT_STYLE.LOW
          const sent = SENT_STYLE[a.sentiment] ?? SENT_STYLE.neutral
          return (
            <div key={i} className="rounded-xl p-3 transition-colors"
                 style={{ background: 'rgba(185,103,255,0.05)', border: '1px solid rgba(185,103,255,0.15)' }}>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-medium" style={{ color: 'rgba(185,103,255,0.65)' }}>{a.source}</span>
                <span className="text-xs" style={{ color: 'rgba(185,103,255,0.4)' }}>{timeAgo(a.hours_ago)}</span>
              </div>

              {a.url ? (
                <a href={a.url} target="_blank" rel="noopener noreferrer"
                   className="text-sm leading-snug line-clamp-2 block mb-2 transition-colors"
                   style={{ color: 'rgba(232,213,255,0.85)' }}
                   onMouseEnter={e => { e.target.style.color = '#FF71CE'; e.target.style.textShadow = '0 0 8px rgba(255,113,206,0.5)' }}
                   onMouseLeave={e => { e.target.style.color = 'rgba(232,213,255,0.85)'; e.target.style.textShadow = 'none' }}>
                  {a.headline}
                </a>
              ) : (
                <p className="text-sm leading-snug line-clamp-2 mb-2" style={{ color: 'rgba(232,213,255,0.85)' }}>{a.headline}</p>
              )}

              <div className="flex items-center gap-1.5">
                <span className="text-xs px-2 py-0.5 rounded font-semibold"
                      style={{ color: imp.color, background: imp.bg, border: `1px solid ${imp.color}40` }}>
                  {a.impact_weight}
                </span>
                <span className="text-xs px-2 py-0.5 rounded capitalize"
                      style={{ color: sent.color, background: sent.bg, border: `1px solid ${sent.border}` }}>
                  {a.sentiment}
                </span>
                <span className="text-xs ml-auto" style={{ color: 'rgba(185,103,255,0.45)' }}>{Math.round(a.confidence * 100)}% conf.</span>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
