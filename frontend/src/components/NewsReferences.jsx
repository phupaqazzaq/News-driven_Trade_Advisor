import { useState } from 'react'

const SENT_PILL = {
  bullish: { color: '#34F5A0', bg: 'rgba(52,245,160,0.12)', border: 'rgba(52,245,160,0.35)' },
  bearish: { color: '#FF8FA0', bg: 'rgba(255,143,160,0.12)', border: 'rgba(255,143,160,0.35)' },
  neutral: { color: '#3DE0E0', bg: 'rgba(61,224,224,0.1)', border: 'rgba(61,224,224,0.3)' },
}

const IMPACT_COLOR = {
  HIGH:   '#FF8FA0',
  MEDIUM: '#3DE0E0',
  LOW:    'var(--bio-dim)',
}

const FILTERS = ['all', 'bullish', 'bearish', 'neutral']

const FILTER_ACTIVE = {
  all:     { color: '#34F5A0', bg: 'rgba(52,245,160,0.12)', border: 'rgba(52,245,160,0.45)' },
  bullish: { color: '#34F5A0', bg: 'rgba(52,245,160,0.1)',  border: 'rgba(52,245,160,0.4)' },
  bearish: { color: '#FF8FA0', bg: 'rgba(255,143,160,0.1)', border: 'rgba(255,143,160,0.4)' },
  neutral: { color: '#3DE0E0', bg: 'rgba(61,224,224,0.1)',  border: 'rgba(61,224,224,0.3)' },
}

function timeAgo(hours) {
  if (hours == null) return ''
  if (hours < 1)  return `${Math.round(hours * 60)}m ago`
  if (hours < 48) return `${Math.round(hours)}h ago`
  return `${Math.round(hours / 24)}d ago`
}

export default function NewsReferences({ articles }) {
  const [filter, setFilter]     = useState('all')
  const [expanded, setExpanded] = useState(false)

  if (!articles?.length) return null

  const filtered = filter === 'all' ? articles : articles.filter(a => a.sentiment === filter)
  const shown    = expanded ? filtered : filtered.slice(0, 8)

  const counts = {
    all:     articles.length,
    bullish: articles.filter(a => a.sentiment === 'bullish').length,
    bearish: articles.filter(a => a.sentiment === 'bearish').length,
    neutral: articles.filter(a => a.sentiment === 'neutral').length,
  }

  return (
    <div className="rounded-3xl p-4 md:p-5 backdrop-blur-sm"
         style={{ background: 'rgba(14,28,22,0.78)', border: '1px solid var(--bio-border)' }}>
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-serif text-sm font-semibold" style={{ color: 'var(--bio-text)' }}>All References</h3>
        <span className="text-xs" style={{ color: 'var(--bio-dim)' }}>{articles.length} articles</span>
      </div>

      <div className="flex gap-1.5 mb-4 flex-wrap">
        {FILTERS.map(f => {
          const active = filter === f
          const s = FILTER_ACTIVE[f]
          return (
            <button key={f} onClick={() => { setFilter(f); setExpanded(false) }}
              className="text-xs px-2.5 py-1 rounded-full capitalize transition-colors cursor-pointer"
              style={active
                ? { color: s.color, background: s.bg, border: `1px solid ${s.border}` }
                : { color: 'var(--bio-muted)', background: 'rgba(30,58,44,0.4)', border: '1px solid var(--bio-border)' }}>
              {f} <span style={{ opacity: 0.6 }}>({counts[f]})</span>
            </button>
          )
        })}
      </div>

      <div className="space-y-0.5">
        {shown.map((a, i) => {
          const sp = SENT_PILL[a.sentiment] ?? SENT_PILL.neutral
          return (
            <div key={i} className="flex items-start gap-2 py-2 rounded-lg px-1"
                 style={{ borderBottom: '1px solid rgba(30,58,44,0.4)' }}>
              <span className="text-xs font-mono w-10 shrink-0 pt-0.5"
                    style={{ color: IMPACT_COLOR[a.impact_weight] ?? IMPACT_COLOR.LOW }}>
                {a.impact_weight}
              </span>
              <span className="text-xs px-1.5 py-0.5 rounded-full shrink-0 capitalize"
                    style={{ color: sp.color, background: sp.bg, border: `1px solid ${sp.border}` }}>
                {a.sentiment}
              </span>
              <div className="flex-1 min-w-0">
                {a.url ? (
                  <a href={a.url} target="_blank" rel="noopener noreferrer"
                     className="text-xs leading-snug line-clamp-2 block transition-colors"
                     style={{ color: 'var(--bio-text)' }}
                     onMouseEnter={e => e.target.style.color = '#34F5A0'}
                     onMouseLeave={e => e.target.style.color = 'var(--bio-text)'}>
                    {a.headline}
                  </a>
                ) : (
                  <p className="text-xs leading-snug line-clamp-2" style={{ color: 'var(--bio-text)' }}>{a.headline}</p>
                )}
                <div className="flex gap-2 mt-0.5">
                  <span className="text-xs" style={{ color: 'var(--bio-dim)' }}>{a.source}</span>
                  <span className="text-xs" style={{ color: 'var(--bio-border)' }}>·</span>
                  <span className="text-xs" style={{ color: 'var(--bio-dim)' }}>{timeAgo(a.hours_ago)}</span>
                  <span className="text-xs" style={{ color: 'var(--bio-border)' }}>·</span>
                  <span className="text-xs" style={{ color: 'var(--bio-dim)' }}>{Math.round(a.confidence * 100)}% conf.</span>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {filtered.length > 8 && (
        <button onClick={() => setExpanded(!expanded)}
          className="mt-3 w-full text-xs py-2 rounded-full transition-colors cursor-pointer"
          style={{ color: 'var(--bio-muted)', border: '1px solid var(--bio-border)' }}
          onMouseEnter={e => { e.currentTarget.style.color = '#34F5A0'; e.currentTarget.style.borderColor = 'rgba(52,245,160,0.4)' }}
          onMouseLeave={e => { e.currentTarget.style.color = 'var(--bio-muted)'; e.currentTarget.style.borderColor = 'var(--bio-border)' }}>
          {expanded ? 'Show less' : `Show ${filtered.length - 8} more articles`}
        </button>
      )}
    </div>
  )
}
