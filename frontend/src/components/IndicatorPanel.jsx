const VOTE_STYLE = {
  1:    { dot: 'bg-emerald-500', text: 'text-emerald-400', label: 'Bullish' },
  0:    { dot: 'bg-slate-500',   text: 'text-slate-500',   label: 'Neutral' },
  '-1': { dot: 'bg-red-500',     text: 'text-red-400',     label: 'Bearish' },
}

function fmt(v) {
  if (v == null || isNaN(v)) return ''
  if (Math.abs(v) >= 1000) return v.toFixed(0)
  if (Math.abs(v) >= 10)   return v.toFixed(1)
  return v.toFixed(2)
}

export default function IndicatorPanel({ votes }) {
  if (!votes?.length) return null

  const bullish = votes.filter(v => v.vote === 1).length
  const bearish = votes.filter(v => v.vote === -1).length
  const neutral  = votes.filter(v => v.vote === 0).length
  const total    = votes.length

  return (
    <div className="bg-slate-800 rounded-xl p-5 border border-slate-700">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-slate-300 uppercase tracking-wider">
          Technical Indicators
        </h3>
        <div className="flex gap-3 text-xs">
          <span className="text-emerald-400">{bullish} bullish</span>
          <span className="text-slate-500">{neutral} neutral</span>
          <span className="text-red-400">{bearish} bearish</span>
        </div>
      </div>

      {/* Distribution bar */}
      <div className="flex h-1.5 rounded-full overflow-hidden mb-4 gap-px">
        {bullish > 0 && (
          <div className="bg-emerald-500 transition-all" style={{ width: `${(bullish / total) * 100}%` }} />
        )}
        {neutral > 0 && (
          <div className="bg-slate-600 transition-all" style={{ width: `${(neutral / total) * 100}%` }} />
        )}
        {bearish > 0 && (
          <div className="bg-red-500 transition-all" style={{ width: `${(bearish / total) * 100}%` }} />
        )}
      </div>

      <div className="space-y-0.5">
        {votes.map(v => {
          const s = VOTE_STYLE[v.vote] ?? VOTE_STYLE[0]
          return (
            <div key={v.name} className="flex items-center gap-3 py-1.5 border-b border-slate-700/40 last:border-0">
              <div className={`w-2 h-2 rounded-full flex-shrink-0 ${s.dot}`} />
              <span className="text-slate-400 text-xs font-mono w-14 flex-shrink-0">{v.name}</span>
              <span className="text-slate-300 text-sm flex-1 leading-tight">{v.label}</span>
              {v.value != null && (
                <span className="text-slate-600 text-xs font-mono tabular-nums">{fmt(v.value)}</span>
              )}
              <span className={`text-xs font-medium w-12 text-right ${s.text}`}>{s.label}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
