const CONSENSUS = {
  strong_buy:   { label: 'STRONG BUY',   dots: 5, color: '#3DFFA8' },
  buy:          { label: 'BUY',          dots: 4, color: '#3DFFA8' },
  hold:         { label: 'HOLD',         dots: 3, color: '#45E8E8' },
  underperform: { label: 'UNDERPERFORM', dots: 2, color: '#FF8FA6' },
  sell:         { label: 'STRONG SELL',  dots: 1, color: '#FF8FA6' },
}

function GrowthRow({ label, value }) {
  if (value == null) return null
  const pct   = Math.round(value * 100)
  const color = pct >= 0 ? '#3DFFA8' : '#FF8FA6'
  const arrow = pct >= 0 ? '▲' : '▼'
  return (
    <div className="flex justify-between items-center py-2" style={{ borderBottom: '1px solid rgba(29,58,43,0.5)' }}>
      <span className="text-sm" style={{ color: 'var(--bio-muted)' }}>{label}</span>
      <span className="font-mono text-sm font-medium" style={{ color }}>{arrow} {pct > 0 ? '+' : ''}{pct}%</span>
    </div>
  )
}

function StatRow({ label, value }) {
  if (value == null) return null
  return (
    <div className="flex justify-between items-center py-2" style={{ borderBottom: '1px solid rgba(29,58,43,0.5)' }}>
      <span className="text-sm" style={{ color: 'var(--bio-muted)' }}>{label}</span>
      <span className="font-mono text-sm" style={{ color: 'var(--bio-text)' }}>{value}</span>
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
    <div className="bio-card rounded-[26px_34px_28px_32px] p-4 md:p-5 space-y-4">

      <div>
        <p className="text-xs uppercase tracking-widest mb-2" style={{ color: 'var(--bio-dim)' }}>Analyst Consensus</p>
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex gap-1">
            {Array.from({ length: 5 }, (_, i) => (
              <span key={i} className="w-2.5 h-2.5"
                    style={i < c.dots
                      ? { background: c.color, boxShadow: `0 0 8px ${c.color}`, borderRadius: '42% 58% 55% 45% / 48% 45% 55% 52%' }
                      : { background: 'var(--bio-border)', borderRadius: '9999px' }} />
            ))}
          </div>
          <span className="font-bold text-sm" style={{ color: c.color }}>{c.label}</span>
          {analyst.recommendation_mean > 0 && (
            <span className="text-xs font-mono" style={{ color: 'var(--bio-dim)' }}>
              ({analyst.recommendation_mean.toFixed(1)} / 5.0)
            </span>
          )}
          <span className="text-xs ml-auto" style={{ color: 'var(--bio-dim)' }}>
            from {analyst.analyst_count} analyst{analyst.analyst_count !== 1 ? 's' : ''}
          </span>
        </div>
      </div>

      {hasTargets && (
        <div>
          <p className="text-xs uppercase tracking-widest mb-2" style={{ color: 'var(--bio-dim)' }}>12-Month Price Target</p>
          <div className="flex items-baseline gap-3 mb-3">
            <span className="font-bold text-lg font-mono" style={{ color: 'var(--bio-text)' }}>{fmt(analyst.target_mean)}</span>
            {analyst.upside_pct != null && (
              <span className="text-sm font-medium" style={{ color: analyst.upside_pct >= 0 ? '#3DFFA8' : '#FF8FA6' }}>
                {analyst.upside_pct >= 0 ? '▲' : '▼'} {analyst.upside_pct >= 0 ? '+' : ''}{analyst.upside_pct}% upside
              </span>
            )}
          </div>

          {hasRange && (
            <div>
              <div className="flex justify-between text-xs mb-1" style={{ color: 'var(--bio-dim)' }}>
                <span>{fmt(analyst.target_low)}</span>
                <span>range</span>
                <span>{fmt(analyst.target_high)}</span>
              </div>
              <div className="relative h-2 rounded-full" style={{ background: 'rgba(29,58,43,0.8)' }}>
                <div className="absolute inset-0 rounded-full"
                     style={{ background: 'linear-gradient(90deg, rgba(255,143,166,0.3), rgba(69,232,232,0.3), rgba(61,255,168,0.3))' }} />
                {meanPct != null && (
                  <div className="absolute top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full"
                       style={{ left: `calc(${meanPct}% - 5px)`, background: '#EAF7F0', boxShadow: '0 0 8px rgba(234,247,240,0.8)' }}
                       title={`Mean: ${fmt(analyst.target_mean)}`} />
                )}
              </div>
              {analyst.target_median && (
                <p className="text-xs mt-1" style={{ color: 'var(--bio-dim)' }}>Median: {fmt(analyst.target_median)}</p>
              )}
            </div>
          )}
        </div>
      )}

      {(hasGrowth || hasMultiples) && (
        <div>
          <p className="text-xs uppercase tracking-widest mb-1" style={{ color: 'var(--bio-dim)' }}>Growth Estimates</p>
          <GrowthRow label="EPS Growth (TTM)"     value={analyst.eps_growth} />
          <GrowthRow label="Revenue Growth (TTM)" value={analyst.revenue_growth} />
          <StatRow   label="Forward P/E"  value={analyst.forward_pe  != null ? `${analyst.forward_pe.toFixed(1)}×` : null} />
          <StatRow   label="Forward EPS"  value={analyst.forward_eps != null ? `${currSym}${analyst.forward_eps.toFixed(2)}` : null} />
        </div>
      )}
    </div>
  )
}
