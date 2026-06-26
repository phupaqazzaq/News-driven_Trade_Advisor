import { useState } from 'react'

const SENT_PILL = {
  bullish: { color: '#05FFA1', bg: 'rgba(5,255,161,0.1)',   border: 'rgba(5,255,161,0.35)' },
  bearish: { color: '#FF355E', bg: 'rgba(255,53,94,0.1)',   border: 'rgba(255,53,94,0.35)' },
  neutral: { color: '#FF71CE', bg: 'rgba(255,113,206,0.1)', border: 'rgba(255,113,206,0.35)' },
}

const IMPACT_COLOR = {
  HIGH:   '#FF355E',
  MEDIUM: '#FF71CE',
  LOW:    'rgba(185,103,255,0.35)',
}

const FILTERS = ['all', 'bullish', 'bearish', 'neutral']

function timeAgo(hours) {
  if (hours == null) return ''
  if (hours < 1) return `${Math.round(hours * 60)}m ago`
  if (hours < 48) return `${Math.round(hours)}h ago`
  return `${Math.round(hours / 24)}d ago`
}

const FILTER_ACTIVE = {
  all:     { color: '#FF71CE',  bg: 'rgba(255,113,206,0.12)', border: 'rgba(255,113,206,0.45)' },
  bullish: { color: '#05FFA1',  bg: 'rgba(5,255,161,0.1)',    border: 'rgba(5,255,161,0.4)' },
  bearish: { color: '#FF355E',  bg: 'rgba(255,53,94,0.1)',    border: 'rgba(255,53,94,0.4)' },
  neutral: { color: '#FF71CE',  bg: 'rgba(255,113,206,0.08)', border: 'rgba(255,113,206,0.3)' },
}

export default function NewsReferences({ articles }) {
  const [filter, setFilter]   = useState('all')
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
    <div className="rounded-2xl backdrop-blur-sm p-4 md:p-5"
         style={{ background: 'rgba(19,0,40,0.75)', border: '1px solid rgba(185,103,255,0.2)' }}>

      <div className="flex items-center justify-between mb-4">
        <h3 className="font-pixel text-[9px] uppercase tracking-widest"
            style={{ color: 'rgba(185,103,255,0.6)' }}>
          All References
        </h3>
        <span className="text-xs font-mono" style={{ color: 'rgba(185,103,255,0.35)' }}>{articles.length} articles</span>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-1.5 mb-4 flex-wrap">
        {FILTERS.map(f => {
          const active = filter === f
          const s = FILTER_ACTIVE[f]
          return (
            <button key={f} onClick={() => { setFilter(f); setExpanded(false) }}
              className="text-xs px-2.5 py-1 rounded-full capitalize transition-all cursor-pointer"
              style={active
                ? { color: s.color, background: s.bg, border: `1px solid ${s.border}` }
                : { color: 'rgba(185,103,255,0.45)', background: 'rgba(185,103,255,0.06)', border: '1px solid rgba(185,103,255,0.2)' }}>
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
                 style={{ borderBottom: '1px solid rgba(185,103,255,0.08)' }}>
              <span className="text-xs font-mono w-10 shrink-0 pt-0.5" style={{ color: IMPACT_COLOR[a.impact_weight] ?? IMPACT_COLOR.LOW }}>
                {a.impact_weight}
              </span>

              <span className="text-[10px] px-1.5 py-0.5 rounded shrink-0 capitalize"
                    style={{ color: sp.color, background: sp.bg, border: `1px solid ${sp.border}` }}>
                {a.sentiment}
              </span>

              <div className="flex-1 min-w-0">
                {a.url ? (
                  <a href={a.url} target="_blank" rel="noopener noreferrer"
                     className="text-xs leading-snug line-clamp-2 block transition-colors"
                     style={{ color: 'rgba(232,213,255,0.75)' }}
                     onMouseEnter={e => e.target.style.color = '#01CDFE'}
                     onMouseLeave={e => e.target.style.color = 'rgba(232,213,255,0.75)'}>
                    {a.headline}
                  </a>
                ) : (
                  <p className="text-xs leading-snug line-clamp-2" style={{ color: 'rgba(232,213,255,0.75)' }}>
                    {a.headline}
                  </p>
                )}
                <div className="flex gap-2 mt-0.5">
                  <span className="text-xs" style={{ color: 'rgba(185,103,255,0.3)' }}>{a.source}</span>
                  <span className="text-xs" style={{ color: 'rgba(185,103,255,0.2)' }}>·</span>
                  <span className="text-xs" style={{ color: 'rgba(185,103,255,0.3)' }}>{timeAgo(a.hours_ago)}</span>
                  <span className="text-xs" style={{ color: 'rgba(185,103,255,0.2)' }}>·</span>
                  <span className="text-xs font-mono" style={{ color: 'rgba(185,103,255,0.3)' }}>{Math.round(a.confidence * 100)}% conf.</span>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {filtered.length > 8 && (
        <button onClick={() => setExpanded(!expanded)}
          className="mt-3 w-full text-xs py-2 rounded-lg transition-all cursor-pointer"
          style={{ color: 'rgba(185,103,255,0.5)', border: '1px solid rgba(185,103,255,0.2)', background: 'rgba(185,103,255,0.04)' }}
          onMouseEnter={e => e.currentTarget.style.color = '#FF71CE'}
          onMouseLeave={e => e.currentTarget.style.color = 'rgba(185,103,255,0.5)'}>
          {expanded ? 'Show less' : `Show ${filtered.length - 8} more articles`}
        </button>
      )}
    </div>
  )
}
