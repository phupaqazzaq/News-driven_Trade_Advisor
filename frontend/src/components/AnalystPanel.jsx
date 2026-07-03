const CONSENSUS = {
  strong_buy:   { label: 'STRONG BUY',   dots: 5, color: '#A7F070' },
  buy:          { label: 'BUY',          dots: 4, color: '#A7F070' },
  hold:         { label: 'HOLD',         dots: 3, color: '#FFCD75' },
  underperform: { label: 'UNDERPERFORM', dots: 2, color: '#EF7D57' },
  sell:         { label: 'STRONG SELL',  dots: 1, color: '#B13E53' },
}

function GrowthRow({ label, value }) {
  if (value == null) return null
  const pct   = Math.round(value * 100)
  const color = pct >= 0 ? '#A7F070' : '#B13E53'
  const arrow = pct >= 0 ? '▲' : '▼'
  return (
    <div className="flex justify-between items-center py-2" style={{ borderBottom: '2px solid rgba(86,108,134,0.3)' }}>
      <span className="text-sm" style={{ color: 'var(--px-muted)' }}>{label}</span>
      <span className="font-mono text-sm font-medium" style={{ color }}>{arrow} {pct > 0 ? '+' : ''}{pct}%</span>
    </div>
  )
}

function StatRow({ label, value }) {
  if (value == null) return null
  return (
    <div className="flex justify-between items-center py-2" style={{ borderBottom: '2px solid rgba(86,108,134,0.3)' }}>
      <span className="text-sm" style={{ color: 'var(--px-muted)' }}>{label}</span>
      <span className="font-mono text-sm" style={{ color: 'var(--px-text)' }}>{value}</span>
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
    <div className="pixel-box p-4 md:p-5 space-y-4" style={{ background: 'var(--px-surface)' }}>
      <div>
        <p className="font-head text-[11px] uppercase tracking-wider mb-2" style={{ color: 'var(--px-dim)' }}>Analyst Consensus</p>
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex gap-1">
            {Array.from({ length: 5 }, (_, i) => (
              <span key={i} className="w-3 h-3" style={{ background: i < c.dots ? c.color : 'var(--px-border)' }} />
            ))}
          </div>
          <span className="font-head text-sm" style={{ color: c.color }}>{c.label}</span>
          {analyst.recommendation_mean > 0 && (
            <span className="font-mono text-xs" style={{ color: 'var(--px-dim)' }}>
              ({analyst.recommendation_mean.toFixed(1)}/5.0)
            </span>
          )}
          <span className="text-xs ml-auto" style={{ color: 'var(--px-dim)' }}>
            {analyst.analyst_count} analyst{analyst.analyst_count !== 1 ? 's' : ''}
          </span>
        </div>
      </div>

      {hasTargets && (
        <div>
          <p className="font-head text-[11px] uppercase tracking-wider mb-2" style={{ color: 'var(--px-dim)' }}>12-Month Target</p>
          <div className="flex items-baseline gap-3 mb-3">
            <span className="font-mono text-lg font-semibold" style={{ color: 'var(--px-text)' }}>{fmt(analyst.target_mean)}</span>
            {analyst.upside_pct != null && (
              <span className="font-mono text-sm font-medium" style={{ color: analyst.upside_pct >= 0 ? '#A7F070' : '#B13E53' }}>
                {analyst.upside_pct >= 0 ? '▲' : '▼'} {analyst.upside_pct >= 0 ? '+' : ''}{analyst.upside_pct}%
              </span>
            )}
          </div>

          {hasRange && (
            <div>
              <div className="flex justify-between text-xs mb-1" style={{ color: 'var(--px-dim)' }}>
                <span>{fmt(analyst.target_low)}</span>
                <span className="font-head text-[10px]">RANGE</span>
                <span>{fmt(analyst.target_high)}</span>
              </div>
              <div className="relative h-3 flex gap-px" style={{ background: 'rgba(86,108,134,0.3)' }}>
                {Array.from({ length: 20 }, (_, i) => {
                  const seg = (i / 20) * 100
                  const color = seg < 40 ? '#B13E53' : seg < 65 ? '#FFCD75' : '#A7F070'
                  return <div key={i} className="flex-1" style={{ background: `${color}55` }} />
                })}
                {meanPct != null && (
                  <div className="absolute top-0 bottom-0 w-1.5" style={{ left: `calc(${meanPct}% - 3px)`, background: 'var(--px-text)' }} />
                )}
              </div>
              {analyst.target_median && (
                <p className="text-xs mt-1" style={{ color: 'var(--px-dim)' }}>Median: {fmt(analyst.target_median)}</p>
              )}
            </div>
          )}
        </div>
      )}

      {(hasGrowth || hasMultiples) && (
        <div>
          <p className="font-head text-[11px] uppercase tracking-wider mb-1" style={{ color: 'var(--px-dim)' }}>Growth Estimates</p>
          <GrowthRow label="EPS Growth (TTM)"     value={analyst.eps_growth} />
          <GrowthRow label="Revenue Growth (TTM)" value={analyst.revenue_growth} />
          <StatRow   label="Forward P/E"  value={analyst.forward_pe  != null ? `${analyst.forward_pe.toFixed(1)}x` : null} />
          <StatRow   label="Forward EPS"  value={analyst.forward_eps != null ? `${currSym}${analyst.forward_eps.toFixed(2)}` : null} />
        </div>
      )}
    </div>
  )
}
