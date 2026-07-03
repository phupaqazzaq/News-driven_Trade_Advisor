import { useState } from 'react'
import { addToWatchlist, removeFromWatchlist } from '../api'
import MarketBadge from './MarketBadge'
import RankBadge from './RankBadge'

const VERDICT_STYLES = {
  'BUY': {
    accent: '#05FFA1', glowClass: 'glow-mint', icon: '↑',
    badgeStyle: { background: 'rgba(5,255,161,0.08)', border: '1px solid rgba(5,255,161,0.55)', color: '#05FFA1', '--badge-glow': 'rgba(5,255,161,0.35)' },
    cardGlow: { boxShadow: '0 0 0 1px rgba(5,255,161,0.2), 0 0 40px rgba(5,255,161,0.08)' },
  },
  'WAIT': {
    accent: '#01CDFE', glowClass: 'glow-cyan', icon: '~',
    badgeStyle: { background: 'rgba(1,205,254,0.08)', border: '1px solid rgba(1,205,254,0.55)', color: '#01CDFE', '--badge-glow': 'rgba(1,205,254,0.32)' },
    cardGlow: { boxShadow: '0 0 0 1px rgba(1,205,254,0.18), 0 0 36px rgba(1,205,254,0.07)' },
  },
  'SELL / AVOID': {
    accent: '#FF355E', glowClass: 'glow-red', icon: '↓',
    badgeStyle: { background: 'rgba(255,53,94,0.08)', border: '1px solid rgba(255,53,94,0.55)', color: '#FF355E', '--badge-glow': 'rgba(255,53,94,0.32)' },
    cardGlow: { boxShadow: '0 0 0 1px rgba(255,53,94,0.18), 0 0 36px rgba(255,53,94,0.07)' },
  },
}

function ScoreBar({ label, score }) {
  const pct  = Math.round(score * 100)
  const fill = score >= 0.62 ? '#05FFA1' : score >= 0.42 ? '#01CDFE' : '#FF355E'
  return (
    <div>
      <div className="flex justify-between text-xs mb-1.5">
        <span style={{ color: 'rgba(232,213,255,0.5)' }}>{label}</span>
        <span className="font-mono font-semibold" style={{ color: fill }}>{pct}%</span>
      </div>
      <div className="h-2 rounded-full overflow-hidden" style={{ background: 'rgba(185,103,255,0.15)' }}>
        <div className="h-full rounded-full transition-all duration-700"
             style={{ width: `${pct}%`, background: `linear-gradient(90deg, ${fill}90, ${fill})`, boxShadow: `0 0 8px ${fill}70` }} />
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
    <div className="vice-card rounded-2xl p-4 md:p-6" style={style.cardGlow}>

      {/* Top row */}
      <div className="flex items-start justify-between gap-3 mb-1">
        <div className="flex items-center gap-2 flex-wrap min-w-0">
          <span className="font-mono font-bold text-2xl md:text-3xl tracking-tight text-white">
            {result.ticker}
          </span>
          <MarketBadge market={result.market} />
          {rankInfo && <RankBadge rank={rankInfo.rank} rankChange={rankInfo.rank_change} />}
          {noAnalyst && (
            <span className="text-xs px-2 py-0.5 rounded font-mono"
                  style={{ border: '1px solid rgba(185,103,255,0.3)', color: 'rgba(185,103,255,0.7)', background: 'rgba(185,103,255,0.08)' }}>
              {noAnalystLabel}
            </span>
          )}
          {result.cached && (
            <span className="text-xs font-mono px-2 py-0.5 rounded"
                  style={{ color: 'rgba(185,103,255,0.4)', border: '1px solid rgba(185,103,255,0.2)' }}>
              cached
            </span>
          )}
        </div>

        <button onClick={toggleWatchlist} disabled={wlLoading}
          className="shrink-0 min-w-[44px] min-h-[44px] flex items-center justify-center px-3 rounded-xl text-sm font-medium transition-colors cursor-pointer disabled:opacity-40"
          style={watchlisted
            ? { background: 'rgba(255,113,206,0.15)', border: '1px solid rgba(255,113,206,0.5)', color: '#FF71CE' }
            : { background: 'rgba(185,103,255,0.08)', border: '1px solid rgba(185,103,255,0.25)', color: 'rgba(185,103,255,0.7)' }}>
          {watchlisted ? '★' : '☆'}
        </button>
      </div>

      {/* Name + price */}
      <div className="flex items-baseline gap-2 flex-wrap mb-5">
        <p className="text-sm leading-snug" style={{ color: 'rgba(232,213,255,0.5)' }}>
          {result.name}{result.sector ? ` · ${result.sector}` : ''}
        </p>
        {price && <span className="font-mono text-sm font-medium ml-auto shrink-0 text-white">{price}</span>}
      </div>

      {/* Verdict — neon sign breathing to the beat */}
      <div className="flex items-center gap-4 md:gap-6 mb-5 flex-wrap">
        <div className={`animate-badge-breathe inline-flex items-center gap-2.5 px-6 py-3 rounded-xl font-extrabold italic uppercase text-2xl md:text-3xl tracking-wide ${style.glowClass}`}
             style={style.badgeStyle}>
          <span className="not-italic text-xl md:text-2xl">{style.icon}</span>
          <span>{result.verdict}</span>
        </div>
        <div className="flex flex-col">
          <span className="font-mono font-bold text-2xl md:text-3xl leading-none text-white">
            {result.confidence_pct}%
          </span>
          <span className="text-[10px] font-bold uppercase tracking-[0.22em] mt-1" style={{ color: 'rgba(185,103,255,0.55)' }}>
            confidence
          </span>
        </div>
      </div>

      {/* Score bars */}
      <div className="grid grid-cols-3 gap-3 md:gap-4 max-w-lg">
        <ScoreBar label="Technical" score={result.scores.technical} />
        <ScoreBar label="Sentiment" score={result.scores.sentiment} />
        <ScoreBar label="Macro"     score={result.scores.macro} />
      </div>

      {/* Suggested */}
      <div className="mt-4 pt-4" style={{ borderTop: '1px solid rgba(185,103,255,0.2)' }}>
        <p className="text-sm leading-relaxed" style={{ color: 'rgba(232,213,255,0.85)' }}>
          <span className="font-semibold uppercase tracking-wider text-xs mr-2" style={{ color: 'rgba(185,103,255,0.6)' }}>Suggested</span>
          {result.suggested_action}
        </p>
      </div>
    </div>
  )
}
