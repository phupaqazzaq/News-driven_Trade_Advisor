const CONSENSUS = {
  strong_buy:   { label: 'STRONG BUY',  dots: 5, color: 'text-emerald-400', dot: 'bg-emerald-400' },
  buy:          { label: 'BUY',         dots: 4, color: 'text-green-400',   dot: 'bg-green-400'   },
  hold:         { label: 'HOLD',        dots: 3, color: 'text-amber-400',   dot: 'bg-amber-400'   },
  underperform: { label: 'UNDERPERFORM',dots: 2, color: 'text-orange-400',  dot: 'bg-orange-400'  },
  sell:         { label: 'STRONG SELL', dots: 1, color: 'text-red-400',     dot: 'bg-red-400'     },
}

function GrowthRow({ label, value }) {
  if (value == null) return null
  const pct = Math.round(value * 100)
  const color = pct >= 0 ? 'text-emerald-400' : 'text-red-400'
  const arrow = pct >= 0 ? '▲' : '▼'
  return (
    <div className="flex justify-between items-center py-1.5 border-b border-slate-700/50 last:border-0">
      <span className="text-slate-400 text-sm">{label}</span>
      <span className={`font-mono text-sm font-medium ${color}`}>{arrow} {pct > 0 ? '+' : ''}{pct}%</span>
    </div>
  )
}

function StatRow({ label, value }) {
  if (value == null) return null
  return (
    <div className="flex justify-between items-center py-1.5 border-b border-slate-700/50 last:border-0">
      <span className="text-slate-400 text-sm">{label}</span>
      <span className="font-mono text-sm text-white">{value}</span>
    </div>
  )
}

const NO_ANALYST_TYPES = new Set(['ETF', 'MUTUALFUND', 'CRYPTOCURRENCY'])

export default function AnalystPanel({ analyst, currency, quoteType }) {
  if (!analyst) return null

  if (analyst.analyst_count === 0) {
    if (!NO_ANALYST_TYPES.has(quoteType)) return null
    const label = quoteType === 'CRYPTOCURRENCY' ? 'Crypto' : 'ETF / Fund'
    return (
      <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-700
                      bg-slate-800/50 text-slate-500 text-sm w-fit">
        <span className="text-base">📊</span>
        <span>{label} — no analyst price targets or consensus ratings</span>
      </div>
    )
  }

  const c = CONSENSUS[analyst.recommendation] ?? CONSENSUS['hold']
  const currSym = currency === 'THB' ? '฿' : '$'
  const fmt = (v) => v != null ? `${currSym}${Number(v).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : null

  const hasTargets = analyst.target_mean != null
  const hasRange = analyst.target_low != null && analyst.target_high != null
  const hasGrowth = analyst.eps_growth != null || analyst.revenue_growth != null
  const hasMultiples = analyst.forward_pe != null || analyst.forward_eps != null

  // Range bar: position markers as % between low and high
  const rangePct = (v) => {
    if (!hasRange || v == null) return null
    const span = analyst.target_high - analyst.target_low
    if (span <= 0) return 50
    return Math.max(0, Math.min(100, ((v - analyst.target_low) / span) * 100))
  }
  const meanPct = rangePct(analyst.target_mean)
  const currPct = rangePct(analyst.target_low != null ? analyst.target_low * 0 + null : null)

  return (
    <div className="rounded-xl border border-slate-700 bg-slate-800/50 p-5 space-y-4">

      {/* Consensus header */}
      <div>
        <p className="text-xs text-slate-500 uppercase tracking-widest mb-2">Analyst Consensus</p>
        <div className="flex items-center gap-3 flex-wrap">
          {/* Dots */}
          <div className="flex gap-1">
            {Array.from({ length: 5 }, (_, i) => (
              <span
                key={i}
                className={`w-3 h-3 rounded-full ${i < c.dots ? c.dot : 'bg-slate-600'}`}
              />
            ))}
          </div>
          <span className={`font-bold text-sm ${c.color}`}>{c.label}</span>
          {analyst.recommendation_mean > 0 && (
            <span className="text-slate-500 text-xs font-mono">
              ({analyst.recommendation_mean.toFixed(1)} / 5.0)
            </span>
          )}
          <span className="text-slate-500 text-xs ml-auto">
            from {analyst.analyst_count} analyst{analyst.analyst_count !== 1 ? 's' : ''}
          </span>
        </div>
      </div>

      {/* Price targets */}
      {hasTargets && (
        <div>
          <p className="text-xs text-slate-500 uppercase tracking-widest mb-2">12-Month Price Target</p>
          <div className="flex items-baseline gap-3 mb-3">
            <span className="text-white font-bold text-lg font-mono">{fmt(analyst.target_mean)}</span>
            {analyst.upside_pct != null && (
              <span className={`text-sm font-medium ${analyst.upside_pct >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                {analyst.upside_pct >= 0 ? '▲' : '▼'} {analyst.upside_pct >= 0 ? '+' : ''}{analyst.upside_pct}% upside
              </span>
            )}
          </div>

          {hasRange && (
            <div>
              <div className="flex justify-between text-xs text-slate-500 mb-1">
                <span>{fmt(analyst.target_low)}</span>
                <span className="text-slate-600 text-xs">range</span>
                <span>{fmt(analyst.target_high)}</span>
              </div>
              <div className="relative h-2 bg-slate-700 rounded-full">
                <div className="absolute inset-0 bg-gradient-to-r from-red-500/30 via-amber-400/30 to-emerald-500/30 rounded-full" />
                {meanPct != null && (
                  <div
                    className="absolute top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-white border-2 border-slate-400 shadow"
                    style={{ left: `calc(${meanPct}% - 5px)` }}
                    title={`Mean: ${fmt(analyst.target_mean)}`}
                  />
                )}
              </div>
              {analyst.target_median && (
                <p className="text-xs text-slate-600 mt-1">Median: {fmt(analyst.target_median)}</p>
              )}
            </div>
          )}
        </div>
      )}

      {/* Growth estimates */}
      {(hasGrowth || hasMultiples) && (
        <div>
          <p className="text-xs text-slate-500 uppercase tracking-widest mb-1">Growth Estimates</p>
          <GrowthRow label="EPS Growth (TTM)"     value={analyst.eps_growth} />
          <GrowthRow label="Revenue Growth (TTM)" value={analyst.revenue_growth} />
          <StatRow   label="Forward P/E"  value={analyst.forward_pe != null ? `${analyst.forward_pe.toFixed(1)}×` : null} />
          <StatRow   label="Forward EPS"  value={analyst.forward_eps != null ? `${currSym}${analyst.forward_eps.toFixed(2)}` : null} />
        </div>
      )}
    </div>
  )
}
