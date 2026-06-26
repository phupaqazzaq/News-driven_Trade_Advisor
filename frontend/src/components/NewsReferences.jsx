import { useState } from 'react'

const SENT_PILL = {
  bullish: { color: '#A7F070' },
  bearish: { color: '#B13E53' },
  neutral: { color: '#FFCD75' },
}

const IMPACT_COLOR = {
  HIGH:   '#B13E53',
  MEDIUM: '#FFCD75',
  LOW:    'var(--px-dim)',
}

const FILTERS = ['all', 'bullish', 'bearish', 'neutral']

const FILTER_COLOR = {
  all:     '#41A6F6',
  bullish: '#A7F070',
  bearish: '#B13E53',
  neutral: '#FFCD75',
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
    <div className="pixel-box p-4 md:p-5" style={{ background: 'var(--px-surface)' }}>
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-pixel text-[9px]" style={{ color: 'var(--px-text)' }}>REFERENCES</h3>
        <span className="text-base" style={{ color: 'var(--px-dim)' }}>{articles.length} articles</span>
      </div>

      <div className="flex gap-1.5 mb-4 flex-wrap">
        {FILTERS.map(f => {
          const active = filter === f
          const c = FILTER_COLOR[f]
          return (
            <button key={f} onClick={() => { setFilter(f); setExpanded(false) }}
              className="font-pixel text-[7px] px-2 py-1.5 uppercase transition-none cursor-pointer"
              style={active
                ? { color: 'var(--px-bg)', background: c, border: `2px solid ${c}` }
                : { color: 'var(--px-muted)', background: 'var(--px-bg)', border: '2px solid var(--px-border)' }}>
              {f} ({counts[f]})
            </button>
          )
        })}
      </div>

      <div>
        {shown.map((a, i) => {
          const sp = SENT_PILL[a.sentiment] ?? SENT_PILL.neutral
          return (
            <div key={i} className="flex items-start gap-2 py-2" style={{ borderBottom: '2px solid rgba(86,108,134,0.25)' }}>
              <span className="font-pixel text-[6px] w-9 shrink-0 pt-1" style={{ color: IMPACT_COLOR[a.impact_weight] ?? IMPACT_COLOR.LOW }}>
                {a.impact_weight}
              </span>
              <span className="w-2.5 h-2.5 shrink-0 mt-1.5" style={{ background: sp.color }} />
              <div className="flex-1 min-w-0">
                {a.url ? (
                  <a href={a.url} target="_blank" rel="noopener noreferrer"
                     className="text-base leading-snug line-clamp-2 block transition-none"
                     style={{ color: 'var(--px-text)' }}
                     onMouseEnter={e => e.target.style.color = 'var(--px-cyan)'}
                     onMouseLeave={e => e.target.style.color = 'var(--px-text)'}>
                    {a.headline}
                  </a>
                ) : (
                  <p className="text-base leading-snug line-clamp-2" style={{ color: 'var(--px-text)' }}>{a.headline}</p>
                )}
                <div className="flex gap-2 mt-0.5 text-sm" style={{ color: 'var(--px-dim)' }}>
                  <span>{a.source}</span><span>·</span>
                  <span>{timeAgo(a.hours_ago)}</span><span>·</span>
                  <span>{Math.round(a.confidence * 100)}%</span>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {filtered.length > 8 && (
        <button onClick={() => setExpanded(!expanded)}
          className="mt-3 w-full font-pixel text-[8px] py-2.5 transition-none cursor-pointer"
          style={{ color: 'var(--px-muted)', border: '2px solid var(--px-border)', background: 'var(--px-bg)' }}
          onMouseEnter={e => { e.currentTarget.style.color = 'var(--px-cyan)'; e.currentTarget.style.borderColor = 'var(--px-cyan)' }}
          onMouseLeave={e => { e.currentTarget.style.color = 'var(--px-muted)'; e.currentTarget.style.borderColor = 'var(--px-border)' }}>
          {expanded ? 'SHOW LESS' : `SHOW ${filtered.length - 8} MORE`}
        </button>
      )}
    </div>
  )
}
