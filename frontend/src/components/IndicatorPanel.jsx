const VOTE_STYLE = {
  1:  { dot: 'bg-emerald-500', text: 'text-emerald-400', label: 'Bullish' },
  0:  { dot: 'bg-slate-500',   text: 'text-slate-400',   label: 'Neutral' },
  '-1': { dot: 'bg-red-500',   text: 'text-red-400',     label: 'Bearish' },
}

export default function IndicatorPanel({ votes }) {
  if (!votes?.length) return null

  const bullish = votes.filter(v => v.vote === 1).length
  const bearish = votes.filter(v => v.vote === -1).length
  const neutral = votes.filter(v => v.vote === 0).length

  return (
    <div className="bg-slate-800 rounded-xl p-5 border border-slate-700">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-slate-300 uppercase tracking-wider">
          Technical Indicators
        </h3>
        <div className="flex gap-3 text-xs">
          <span className="text-emerald-400">{bullish} bullish</span>
          <span className="text-slate-500">{neutral} neutral</span>
          <span className="text-red-400">{bearish} bearish</span>
        </div>
      </div>

      <div className="space-y-2">
        {votes.map(v => {
          const s = VOTE_STYLE[v.vote] ?? VOTE_STYLE[0]
          return (
            <div key={v.name} className="flex items-center gap-3 py-1.5 border-b border-slate-700/50 last:border-0">
              <div className={`w-2 h-2 rounded-full flex-shrink-0 ${s.dot}`} />
              <span className="text-slate-400 text-xs font-mono w-16 flex-shrink-0">{v.name}</span>
              <span className="text-slate-300 text-sm flex-1">{v.label}</span>
              <span className={`text-xs font-medium ${s.text}`}>{s.label}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
