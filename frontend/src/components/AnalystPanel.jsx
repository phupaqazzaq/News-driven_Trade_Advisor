const CONSENSUS = {
  strong_buy:   { label: 'STRONG BUY',   dots: 5, color: '#05FFA1' },
  buy:          { label: 'BUY',          dots: 4, color: '#05FFA1' },
  hold:         { label: 'HOLD',         dots: 3, color: '#FF71CE' },
  underperform: { label: 'UNDERPERFORM', dots: 2, color: '#FF355E' },
  sell:         { label: 'STRONG SELL',  dots: 1, color: '#FF355E' },
}

function GrowthRow({ label, value }) {
  if (value == null) return null
  const pct   = Math.round(value * 100)
  const color = pct >= 0 ? '#05FFA1' : '#FF355E'
  const arrow = pct >= 0 ? '▲' : '▼'
  return (
    <div className="flex justify-between items-center py-2"
         style={{ borderBottom: '1px solid rgba(185,103,255,0.1)' }}>
      <span className="text-sm" style={{ color: 'rgba(185,103,255,0.6)' }}>{label}</span>
      <span className="font-mono text-sm font-medium" style={{ color }}>
        {arrow} {pct > 0 ? '+' : ''}{pct}%
      </span>
    </div>
  )
}

function StatRow({ label, value }) {
  if (value == null) return null
  return (
    <div className="flex justify-between items-center py-2"
         style={{ borderBottom: '1px solid rgba(185,103,255,0.1)' }}>
      <span className="text-sm" style={{ color: 'rgba(185,103,255,0.6)' }}>{label}</span>
      <span className="font-mono text-sm text-white">{value}</span>
    </div>
  )
}

export default function AnalystPanel({ analyst, currency, quoteType }) {
  if (!analyst || analyst.analyst_count === 0) return null

  const c       = CONSENSUS[analyst.recommendation] ?? CONSENSUS['hold']
  const currSym = currency === 'THB' ? '฿' : '$'
  const fmt     = (v) => v != null ? `${currSym}${Number(v).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : null

  const hasTargets   = analyst.target_mean != null
  const hasRange     = analyst.target_low != null && analyst.target_high != null
  const hasGrowth    = analyst.eps_growth != null || analyst.revenue_growth != null
  const hasMultiples = analyst.forward_pe != null || analyst.forward_eps != null

  const rangePct = (v) => {
    if (!hasRange || v == null) return null
    const span = analyst.target_high - analyst.target_low
    if (span <= 0) return 50
    return Math.max(0, Math.min(100, ((v - analyst.target_low) / span) * 100))
  }
  const meanPct = rangePct(analyst.target_mean)

  return (
    <div className="rounded-2xl backdrop-blur-sm p-4 md:p-5 space-y-4"
         style={{ background: 'rgba(19,0,40,0.75)', border: '1px solid rgba(185,103,255,0.2)' }}>

      {/* Consensus */}
      <div>
        <p className="font-pixel text-[9px] uppercase tracking-widest mb-2"
           style={{ color: 'rgba(185,103,255,0.5)' }}>
          Analyst Consensus
        </p>
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex gap-1">
            {Array.from({ length: 5 }, (_, i) => (
              <span key={i} className="w-3 h-3 rounded-full"
                    style={i < c.dots
                      ? { background: c.color, boxShadow: `0 0 6px ${c.color}` }
                      : { background: 'rgba(185,103,255,0.2)' }} />
            ))}
          </div>
          <span className="font-pixel text-xs font-bold" style={{ color: c.color }}>{c.label}</span>
          {analyst.recommendation_mean > 0 && (
            <span className="text-xs font-mono" style={{ color: 'rgba(185,103,255,0.35)' }}>
              ({analyst.recommendation_mean.toFixed(1)} / 5.0)
            </span>
          )}
          <span className="text-xs ml-auto" style={{ color: 'rgba(185,103,255,0.4)' }}>
            from {analyst.analyst_count} analyst{analyst.analyst_count !== 1 ? 's' : ''}
          </span>
        </div>
      </div>

      {/* Price targets */}
      {hasTargets && (
        <div>
          <p className="font-pixel text-[9px] uppercase tracking-widest mb-2"
             style={{ color: 'rgba(185,103,255,0.5)' }}>
            12-Month Price Target
          </p>
          <div className="flex items-baseline gap-3 mb-3">
            <span className="text-white font-bold text-lg font-mono">{fmt(analyst.target_mean)}</span>
            {analyst.upside_pct != null && (
              <span className="text-sm font-medium" style={{ color: analyst.upside_pct >= 0 ? '#05FFA1' : '#FF355E' }}>
                {analyst.upside_pct >= 0 ? '▲' : '▼'} {analyst.upside_pct >= 0 ? '+' : ''}{analyst.upside_pct}% upside
              </span>
            )}
          </div>

          {hasRange && (
            <div>
              <div className="flex justify-between text-xs font-mono mb-1"
                   style={{ color: 'rgba(185,103,255,0.4)' }}>
                <span>{fmt(analyst.target_low)}</span>
                <span style={{ color: 'rgba(185,103,255,0.25)' }}>range</span>
                <span>{fmt(analyst.target_high)}</span>
              </div>
              <div className="relative h-2 rounded-full" style={{ background: 'rgba(185,103,255,0.15)' }}>
                <div className="absolute inset-0 rounded-full"
                     style={{ background: 'linear-gradient(90deg, rgba(255,53,94,0.3), rgba(255,113,206,0.3), rgba(5,255,161,0.3))' }} />
                {meanPct != null && (
                  <div className="absolute top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full"
                       style={{ left: `calc(${meanPct}% - 5px)`, background: '#FF71CE', boxShadow: '0 0 8px #FF71CE' }} />
                )}
              </div>
              {analyst.target_median && (
                <p className="text-xs mt-1 font-mono" style={{ color: 'rgba(185,103,255,0.3)' }}>
                  Median: {fmt(analyst.target_median)}
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {/* Growth estimates */}
      {(hasGrowth || hasMultiples) && (
        <div>
          <p className="font-pixel text-[9px] uppercase tracking-widest mb-1"
             style={{ color: 'rgba(185,103,255,0.5)' }}>
            Growth Estimates
          </p>
          <GrowthRow label="EPS Growth (TTM)"     value={analyst.eps_growth} />
          <GrowthRow label="Revenue Growth (TTM)" value={analyst.revenue_growth} />
          <StatRow   label="Forward P/E"  value={analyst.forward_pe  != null ? `${analyst.forward_pe.toFixed(1)}×` : null} />
          <StatRow   label="Forward EPS"  value={analyst.forward_eps != null ? `${currSym}${analyst.forward_eps.toFixed(2)}` : null} />
        </div>
      )}
    </div>
  )
}
