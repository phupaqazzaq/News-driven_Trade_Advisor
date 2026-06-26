const SENT_STYLE = {
  bullish: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
  bearish: 'bg-red-500/20 text-red-400 border-red-500/30',
  neutral: 'bg-slate-700 text-slate-400 border-slate-600',
}

const IMPACT_STYLE = {
  HIGH:   'text-red-400 bg-red-500/10 border-red-500/20',
  MEDIUM: 'text-amber-400 bg-amber-400/10 border-amber-400/20',
  LOW:    'text-slate-500 bg-slate-700/50 border-slate-600',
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
    <div className="bg-slate-900/80 backdrop-blur-sm rounded-2xl p-4 md:p-5 border border-slate-700/60">
      <h3 className="text-sm font-semibold text-slate-300 uppercase tracking-wider mb-4">
        Key News Drivers
      </h3>

      <div className="space-y-3">
        {drivers.map((a, i) => (
          <div key={i} className="border border-slate-700 rounded-lg p-3 hover:border-slate-600 transition-colors">
            {/* Source + time */}
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-medium text-slate-400">{a.source}</span>
              <span className="text-xs text-slate-600">{timeAgo(a.hours_ago)}</span>
            </div>

            {/* Headline */}
            {a.url ? (
              <a
                href={a.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-slate-200 hover:text-blue-400 leading-snug line-clamp-2 block mb-2 transition-colors"
              >
                {a.headline}
              </a>
            ) : (
              <p className="text-sm text-slate-200 leading-snug line-clamp-2 mb-2">{a.headline}</p>
            )}

            {/* Badges */}
            <div className="flex items-center gap-1.5">
              <span className={`text-xs px-1.5 py-0.5 rounded border font-medium ${IMPACT_STYLE[a.impact_weight] ?? IMPACT_STYLE.LOW}`}>
                {a.impact_weight}
              </span>
              <span className={`text-xs px-1.5 py-0.5 rounded border capitalize ${SENT_STYLE[a.sentiment] ?? SENT_STYLE.neutral}`}>
                {a.sentiment}
              </span>
              <span className="text-xs text-slate-500 ml-auto">{Math.round(a.confidence * 100)}% conf.</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
