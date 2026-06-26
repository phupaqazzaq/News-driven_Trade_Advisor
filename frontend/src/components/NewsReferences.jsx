import { useState } from 'react'

const SENT_PILL = {
  bullish: 'bg-emerald-500/20 text-emerald-400',
  bearish: 'bg-red-500/20 text-red-400',
  neutral: 'bg-slate-700 text-slate-400',
}

const IMPACT_COLOR = {
  HIGH:   'text-red-400',
  MEDIUM: 'text-amber-400',
  LOW:    'text-slate-500',
}

const FILTERS = ['all', 'bullish', 'bearish', 'neutral']

function timeAgo(hours) {
  if (hours == null) return ''
  if (hours < 1) return `${Math.round(hours * 60)}m ago`
  if (hours < 48) return `${Math.round(hours)}h ago`
  return `${Math.round(hours / 24)}d ago`
}

export default function NewsReferences({ articles }) {
  const [filter, setFilter] = useState('all')
  const [expanded, setExpanded] = useState(false)

  if (!articles?.length) return null

  const filtered = filter === 'all' ? articles : articles.filter(a => a.sentiment === filter)
  const shown = expanded ? filtered : filtered.slice(0, 8)

  const counts = {
    all:     articles.length,
    bullish: articles.filter(a => a.sentiment === 'bullish').length,
    bearish: articles.filter(a => a.sentiment === 'bearish').length,
    neutral: articles.filter(a => a.sentiment === 'neutral').length,
  }

  return (
    <div className="bg-slate-900/80 backdrop-blur-sm rounded-2xl p-4 md:p-5 border border-slate-700/60">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-slate-300 uppercase tracking-wider">
          All References
        </h3>
        <span className="text-xs text-slate-500">{articles.length} articles</span>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-1.5 mb-4">
        {FILTERS.map(f => (
          <button
            key={f}
            onClick={() => { setFilter(f); setExpanded(false) }}
            className={`text-xs px-2.5 py-1 rounded-full capitalize transition-colors
              ${filter === f
                ? f === 'bullish' ? 'bg-emerald-500/30 text-emerald-400'
                  : f === 'bearish' ? 'bg-red-500/30 text-red-400'
                  : 'bg-blue-600 text-white'
                : 'bg-slate-700 text-slate-400 hover:text-white'
              }`}
          >
            {f} <span className="opacity-60">({counts[f]})</span>
          </button>
        ))}
      </div>

      {/* Article rows */}
      <div className="space-y-1">
        {shown.map((a, i) => (
          <div
            key={i}
            className="flex items-start gap-2 py-2 border-b border-slate-700/40 last:border-0
                       hover:bg-slate-700/30 rounded px-1 transition-colors group"
          >
            {/* Impact */}
            <span className={`text-xs font-mono w-10 flex-shrink-0 pt-0.5 ${IMPACT_COLOR[a.impact_weight] ?? 'text-slate-500'}`}>
              {a.impact_weight}
            </span>

            {/* Sentiment pill */}
            <span className={`text-xs px-1.5 py-0.5 rounded flex-shrink-0 capitalize ${SENT_PILL[a.sentiment] ?? SENT_PILL.neutral}`}>
              {a.sentiment}
            </span>

            {/* Content */}
            <div className="flex-1 min-w-0">
              {a.url ? (
                <a
                  href={a.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-slate-300 hover:text-blue-400 leading-snug line-clamp-2 block transition-colors"
                >
                  {a.headline}
                </a>
              ) : (
                <p className="text-xs text-slate-300 leading-snug line-clamp-2">{a.headline}</p>
              )}
              <div className="flex gap-2 mt-0.5">
                <span className="text-xs text-slate-600">{a.source}</span>
                <span className="text-xs text-slate-700">·</span>
                <span className="text-xs text-slate-600">{timeAgo(a.hours_ago)}</span>
                <span className="text-xs text-slate-700">·</span>
                <span className="text-xs text-slate-600">{Math.round(a.confidence * 100)}% conf.</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Show more / less */}
      {filtered.length > 8 && (
        <button
          onClick={() => setExpanded(!expanded)}
          className="mt-3 w-full text-xs text-slate-400 hover:text-blue-400 py-2
                     border border-slate-700 rounded-lg hover:border-blue-500/50 transition-colors"
        >
          {expanded
            ? 'Show less'
            : `Show ${filtered.length - 8} more articles`}
        </button>
      )}
    </div>
  )
}
