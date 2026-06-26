const SENT_STYLE = {
  bullish: { color: '#05FFA1', bg: 'rgba(5,255,161,0.08)',  border: 'rgba(5,255,161,0.3)' },
  bearish: { color: '#FF355E', bg: 'rgba(255,53,94,0.08)',  border: 'rgba(255,53,94,0.3)' },
  neutral: { color: '#FF71CE', bg: 'rgba(255,113,206,0.08)', border: 'rgba(255,113,206,0.3)' },
}

const IMPACT_STYLE = {
  HIGH:   { color: '#FF355E', bg: 'rgba(255,53,94,0.1)',    border: 'rgba(255,53,94,0.3)' },
  MEDIUM: { color: '#FF71CE', bg: 'rgba(255,113,206,0.1)',  border: 'rgba(255,113,206,0.3)' },
  LOW:    { color: 'rgba(185,103,255,0.4)', bg: 'transparent', border: 'rgba(185,103,255,0.2)' },
}

function timeAgo(hours) {
  if (hours == null) return ''
  if (hours < 1) return `${Math.round(hours * 60)}m ago`
  if (hours < 48) return `${Math.round(hours)}h ago`
  return `${Math.round(hours / 24)}d ago`
}

export default function KeyDrivers({ articles }) {
  const drivers = (articles ?? []).slice(0, 5)
  if (!drivers.length) return null

  return (
    <div className="rounded-2xl backdrop-blur-sm p-4 md:p-5"
         style={{ background: 'rgba(19,0,40,0.75)', border: '1px solid rgba(185,103,255,0.2)' }}>
      <h3 className="font-pixel text-[9px] uppercase tracking-widest mb-4"
          style={{ color: 'rgba(185,103,255,0.6)' }}>
        Key News Drivers
      </h3>

      <div className="space-y-2.5">
        {drivers.map((a, i) => {
          const imp  = IMPACT_STYLE[a.impact_weight] ?? IMPACT_STYLE.LOW
          const sent = SENT_STYLE[a.sentiment] ?? SENT_STYLE.neutral
          return (
            <div key={i} className="rounded-xl p-3"
                 style={{ background: 'rgba(185,103,255,0.04)', border: '1px solid rgba(185,103,255,0.15)' }}>
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-mono" style={{ color: 'rgba(185,103,255,0.45)' }}>{a.source}</span>
                <span className="text-xs font-mono" style={{ color: 'rgba(185,103,255,0.3)' }}>{timeAgo(a.hours_ago)}</span>
              </div>

              {a.url ? (
                <a href={a.url} target="_blank" rel="noopener noreferrer"
                   className="text-sm leading-snug line-clamp-2 block mb-2 transition-colors"
                   style={{ color: 'rgba(232,213,255,0.8)' }}
                   onMouseEnter={e => e.target.style.color = '#01CDFE'}
                   onMouseLeave={e => e.target.style.color = 'rgba(232,213,255,0.8)'}>
                  {a.headline}
                </a>
              ) : (
                <p className="text-sm leading-snug line-clamp-2 mb-2" style={{ color: 'rgba(232,213,255,0.8)' }}>
                  {a.headline}
                </p>
              )}

              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded"
                      style={{ color: imp.color, background: imp.bg, border: `1px solid ${imp.border}` }}>
                  {a.impact_weight}
                </span>
                <span className="text-[10px] px-1.5 py-0.5 rounded capitalize"
                      style={{ color: sent.color, background: sent.bg, border: `1px solid ${sent.border}` }}>
                  {a.sentiment}
                </span>
                <span className="text-xs font-mono ml-auto" style={{ color: 'rgba(185,103,255,0.35)' }}>
                  {Math.round(a.confidence * 100)}% conf.
                </span>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
