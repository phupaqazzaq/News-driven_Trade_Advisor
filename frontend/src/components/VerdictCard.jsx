import { useState } from 'react'
import { addToWatchlist, removeFromWatchlist } from '../api'
import MarketBadge from './MarketBadge'
import RankBadge from './RankBadge'

const VERDICT_STYLES = {
  'BUY': {
    accent: '#3DFFA8', glowClass: 'glow-green', icon: '↑',
    badgeBg: 'rgba(61,255,168,0.12)', badgeBorder: 'rgba(61,255,168,0.55)', badgeText: '#3DFFA8',
    cellGlow: { '--cell-glow-soft': 'rgba(61,255,168,0.35)', '--cell-glow-inner': 'rgba(61,255,168,0.18)' },
    cardRing: '0 0 0 1px rgba(61,255,168,0.18)',
  },
  'WAIT': {
    accent: '#45E8E8', glowClass: 'glow-cyan', icon: '~',
    badgeBg: 'rgba(69,232,232,0.12)', badgeBorder: 'rgba(69,232,232,0.55)', badgeText: '#45E8E8',
    cellGlow: { '--cell-glow-soft': 'rgba(69,232,232,0.32)', '--cell-glow-inner': 'rgba(69,232,232,0.16)' },
    cardRing: '0 0 0 1px rgba(69,232,232,0.15)',
  },
  'SELL / AVOID': {
    accent: '#FF8FA6', glowClass: 'glow-pink', icon: '↓',
    badgeBg: 'rgba(255,143,166,0.12)', badgeBorder: 'rgba(255,143,166,0.55)', badgeText: '#FF8FA6',
    cellGlow: { '--cell-glow-soft': 'rgba(255,143,166,0.32)', '--cell-glow-inner': 'rgba(255,143,166,0.16)' },
    cardRing: '0 0 0 1px rgba(255,143,166,0.15)',
  },
}

function ScoreBar({ label, score }) {
  const pct  = Math.round(score * 100)
  const fill = score >= 0.62 ? '#3DFFA8' : score >= 0.42 ? '#45E8E8' : '#FF8FA6'
  return (
    <div>
      <div className="flex justify-between text-xs mb-1.5">
        <span style={{ color: 'var(--bio-dim)' }}>{label}</span>
        <span className="font-semibold font-mono" style={{ color: fill }}>{pct}%</span>
      </div>
      <div className="h-2 rounded-full overflow-hidden" style={{ background: 'rgba(29,58,43,0.8)' }}>
        <div className="h-full rounded-full transition-all duration-700"
             style={{ width: `${pct}%`, background: `linear-gradient(90deg, ${fill}90, ${fill})`, boxShadow: `0 0 10px ${fill}70` }} />
      </div>
    </div>
  )
}

const NO_ANALYST_TYPES = new Set(['ETF', 'MUTUALFUND', 'CRYPTOCURRENCY'])

export default function VerdictCard({ result, onWatchlistChange, rankInfo }) {
  const [watchlisted, setWatchlisted] = useState(false)
  const [wlLoading, setWlLoading]     = useState(false)

  const style   = VERDICT_STYLES[result.verdict] ?? VERDICT_STYLES['WAIT']
  const currSym = result.currency === 'THB' ? '฿' : result.currency ?? '$'
  const price   = result.current_price
    ? `${currSym}${Number(result.current_price).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
    : null

  const toggleWatchlist = async () => {
    setWlLoading(true)
    try {
      if (watchlisted) { await removeFromWatchlist(result.ticker); setWatchlisted(false) }
      else             { await addToWatchlist(result.ticker);      setWatchlisted(true)  }
      onWatchlistChange?.()
    } catch (_) {}
    setWlLoading(false)
  }

  const noAnalyst      = result.analyst?.analyst_count === 0 && NO_ANALYST_TYPES.has(result.quote_type)
  const noAnalystLabel = result.quote_type === 'CRYPTOCURRENCY' ? 'Crypto' : 'ETF / Fund'

  return (
    <div className="bio-card relative rounded-[34px_26px_38px_28px] p-4 md:p-6 overflow-hidden"
         style={{ boxShadow: style.cardRing }}>

      {/* Top row */}
      <div className="flex items-start justify-between gap-3 mb-1">
        <div className="flex items-center gap-2 flex-wrap min-w-0">
          <span className="text-2xl md:text-3xl font-bold font-mono tracking-tight" style={{ color: 'var(--bio-text)' }}>
            {result.ticker}
          </span>
          <MarketBadge market={result.market} />
          {rankInfo && <RankBadge rank={rankInfo.rank} rankChange={rankInfo.rank_change} />}
          {noAnalyst && (
            <span className="text-xs px-2 py-0.5 rounded-full"
                  style={{ border: '1px solid var(--bio-border)', color: 'var(--bio-muted)' }}>
              {noAnalystLabel}
            </span>
          )}
          {result.cached && (
            <span className="text-xs px-2 py-0.5 rounded-full font-mono"
                  style={{ color: 'var(--bio-dim)', border: '1px solid var(--bio-border)' }}>cached</span>
          )}
        </div>

        <button onClick={toggleWatchlist} disabled={wlLoading}
          title={watchlisted ? 'Remove from watchlist' : 'Add to watchlist'}
          className="shrink-0 min-w-[44px] min-h-[44px] flex items-center justify-center px-3 rounded-2xl text-sm font-medium transition-colors cursor-pointer disabled:opacity-40"
          style={watchlisted
            ? { background: 'rgba(61,255,168,0.15)', border: '1px solid rgba(61,255,168,0.5)', color: 'var(--bio-green)' }
            : { background: 'rgba(29,58,43,0.5)', border: '1px solid var(--bio-border)', color: 'var(--bio-muted)' }}>
          {watchlisted ? '★' : '☆'}
        </button>
      </div>

      {/* Name + price */}
      <div className="flex items-baseline gap-2 flex-wrap mb-6">
        <p className="font-serif text-sm italic leading-snug" style={{ color: 'var(--bio-muted)' }}>
          {result.name}{result.sector ? ` · ${result.sector}` : ''}
        </p>
        {price && <span className="font-mono text-sm font-medium ml-auto shrink-0" style={{ color: 'var(--bio-text)' }}>{price}</span>}
      </div>

      {/* ── The living verdict cell — the one organism on the page ── */}
      <div className="flex items-center gap-5 md:gap-8 mb-6 flex-wrap">
        <div className={`verdict-cell inline-flex items-center gap-3 px-7 py-4 md:px-9 md:py-5 font-black text-2xl md:text-4xl tracking-wide ${style.glowClass}`}
             style={{
               background: style.badgeBg,
               border: `1.5px solid ${style.badgeBorder}`,
               color: style.badgeText,
               ...style.cellGlow,
             }}>
          <span className="text-xl md:text-3xl">{style.icon}</span>
          <span>{result.verdict}</span>
        </div>
        <div className="flex flex-col">
          <span className="font-bold text-2xl md:text-3xl font-mono leading-none" style={{ color: 'var(--bio-text)' }}>
            {result.confidence_pct}%
          </span>
          <span className="text-xs uppercase tracking-widest mt-1" style={{ color: 'var(--bio-dim)' }}>confidence</span>
        </div>
      </div>

      {/* Score bars */}
      <div className="grid grid-cols-3 gap-3 md:gap-4 max-w-lg">
        <ScoreBar label="Technical" score={result.scores.technical} />
        <ScoreBar label="Sentiment" score={result.scores.sentiment} />
        <ScoreBar label="Macro"     score={result.scores.macro} />
      </div>

      {/* Suggested */}
      <div className="mt-5 pt-4" style={{ borderTop: '1px solid var(--bio-border)' }}>
        <p className="text-sm leading-relaxed" style={{ color: 'var(--bio-text)' }}>
          <span className="font-serif italic mr-1.5" style={{ color: 'var(--bio-muted)' }}>Suggested:</span>
          {result.suggested_action}
        </p>
      </div>
    </div>
  )
}
