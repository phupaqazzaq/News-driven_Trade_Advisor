const SENT_STYLE = {
  bullish: { color: '#34F5A0', border: 'rgba(52,245,160,0.4)', bg: 'rgba(52,245,160,0.08)' },
  bearish: { color: '#FF8FA0', border: 'rgba(255,143,160,0.4)', bg: 'rgba(255,143,160,0.08)' },
  neutral: { color: '#3DE0E0', border: 'rgba(61,224,224,0.4)', bg: 'rgba(61,224,224,0.08)' },
}

const IMPACT_STYLE = {
  HIGH:   { color: '#FF8FA0', bg: 'rgba(255,143,160,0.1)' },
  MEDIUM: { color: '#3DE0E0', bg: 'rgba(61,224,224,0.1)' },
  LOW:    { color: 'var(--bio-dim)', bg: 'rgba(30,58,44,0.5)' },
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
    <div className="rounded-3xl p-4 md:p-5 backdrop-blur-sm"
         style={{ background: 'rgba(14,28,22,0.78)', border: '1px solid var(--bio-border)' }}>
      <h3 className="font-serif text-sm font-semibold mb-4" style={{ color: 'var(--bio-text)' }}>
        Key News Drivers
      </h3>

      <div className="space-y-2.5">
        {drivers.map((a, i) => {
          const imp  = IMPACT_STYLE[a.impact_weight] ?? IMPACT_STYLE.LOW
          const sent = SENT_STYLE[a.sentiment] ?? SENT_STYLE.neutral
          return (
            <div key={i} className="rounded-2xl p-3 transition-colors"
                 style={{ background: 'rgba(30,58,44,0.3)', border: '1px solid var(--bio-border)' }}>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-medium" style={{ color: 'var(--bio-muted)' }}>{a.source}</span>
                <span className="text-xs" style={{ color: 'var(--bio-dim)' }}>{timeAgo(a.hours_ago)}</span>
              </div>

              {a.url ? (
                <a href={a.url} target="_blank" rel="noopener noreferrer"
                   className="text-sm leading-snug line-clamp-2 block mb-2 transition-colors"
                   style={{ color: 'var(--bio-text)' }}
                   onMouseEnter={e => e.target.style.color = '#34F5A0'}
                   onMouseLeave={e => e.target.style.color = 'var(--bio-text)'}>
                  {a.headline}
                </a>
              ) : (
                <p className="text-sm leading-snug line-clamp-2 mb-2" style={{ color: 'var(--bio-text)' }}>{a.headline}</p>
              )}

              <div className="flex items-center gap-1.5">
                <span className="text-xs px-2 py-0.5 rounded-full font-medium"
                      style={{ color: imp.color, background: imp.bg, border: `1px solid ${imp.color}40` }}>
                  {a.impact_weight}
                </span>
                <span className="text-xs px-2 py-0.5 rounded-full capitalize"
                      style={{ color: sent.color, background: sent.bg, border: `1px solid ${sent.border}` }}>
                  {a.sentiment}
                </span>
                <span className="text-xs ml-auto" style={{ color: 'var(--bio-dim)' }}>{Math.round(a.confidence * 100)}% conf.</span>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
