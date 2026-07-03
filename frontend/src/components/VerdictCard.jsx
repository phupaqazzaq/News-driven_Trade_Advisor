import { useState } from 'react'
import { addToWatchlist, removeFromWatchlist } from '../api'
import MarketBadge from './MarketBadge'
import RankBadge from './RankBadge'

const VERDICT_STYLES = {
  'BUY':          { accent: '#A7F070', icon: '▲' },
  'WAIT':         { accent: '#FFCD75', icon: '=' },
  'SELL / AVOID': { accent: '#B13E53', icon: '▼' },
}

function ScoreBar({ label, score }) {
  const pct  = Math.round(score * 100)
  const fill = score >= 0.62 ? '#A7F070' : score >= 0.42 ? '#FFCD75' : '#B13E53'
  const segments = 10
  const litSeg = Math.round((pct / 100) * segments)
  return (
    <div>
      <div className="flex justify-between text-sm mb-1.5">
        <span style={{ color: 'var(--px-muted)' }}>{label}</span>
        <span className="font-mono font-bold" style={{ color: fill }}>{pct}%</span>
      </div>
      <div className="flex gap-px h-3">
        {Array.from({ length: segments }, (_, i) => (
          <div key={i} className="flex-1" style={{ background: i < litSeg ? fill : 'rgba(86,108,134,0.3)' }} />
        ))}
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
  const noAnalystLabel = result.quote_type === 'CRYPTOCURRENCY' ? 'CRYPTO' : 'ETF / FUND'

  return (
    <div className="pixel-box p-4 md:p-6"
         style={{ background: 'var(--px-surface)', borderColor: style.accent, boxShadow: `4px 4px 0 rgba(0,0,0,0.45), inset 0 0 0 2px var(--px-bg)` }}>

      {/* Top row */}
      <div className="flex items-start justify-between gap-3 mb-2">
        <div className="flex items-center gap-2 flex-wrap min-w-0">
          <span className="font-pixel text-lg md:text-2xl" style={{ color: 'var(--px-text)' }}>
            {result.ticker}
          </span>
          <MarketBadge market={result.market} />
          {rankInfo && <RankBadge rank={rankInfo.rank} rankChange={rankInfo.rank_change} />}
          {noAnalyst && (
            <span className="font-head text-[10px] px-2 py-0.5"
                  style={{ border: '2px solid var(--px-border)', color: 'var(--px-muted)' }}>
              {noAnalystLabel}
            </span>
          )}
          {result.cached && (
            <span className="font-head text-[10px] px-2 py-0.5"
                  style={{ color: 'var(--px-dim)', border: '2px solid var(--px-border)' }}>CACHED</span>
          )}
        </div>

        <button onClick={toggleWatchlist} disabled={wlLoading}
          className="shrink-0 min-w-[44px] min-h-[44px] flex items-center justify-center text-lg transition-none cursor-pointer disabled:opacity-40 pixel-box"
          style={watchlisted
            ? { background: 'var(--px-yellow)', color: 'var(--px-bg)', borderColor: 'var(--px-yellow)' }
            : { background: 'var(--px-raised)', color: 'var(--px-muted)' }}>
          {watchlisted ? '★' : '☆'}
        </button>
      </div>

      {/* Name + price */}
      <div className="flex items-baseline gap-2 flex-wrap mb-5">
        <p className="text-sm leading-snug" style={{ color: 'var(--px-muted)' }}>
          {result.name}{result.sector ? ` · ${result.sector}` : ''}
        </p>
        {price && <span className="font-mono font-semibold text-base ml-auto shrink-0" style={{ color: 'var(--px-text)' }}>{price}</span>}
      </div>

      {/* Verdict + confidence */}
      <div className="flex items-center gap-4 md:gap-6 mb-6 flex-wrap">
        <div className="inline-flex items-center gap-3 px-5 py-3.5 font-pixel text-base md:text-xl pixel-box"
             style={{ background: 'var(--px-bg)', borderColor: style.accent, color: style.accent }}>
          <span>{style.icon}</span>
          <span>{result.verdict}</span>
        </div>
        <div className="flex flex-col">
          <span className="font-pixel text-xl md:text-2xl leading-none" style={{ color: 'var(--px-text)' }}>
            {result.confidence_pct}%
          </span>
          <span className="font-head text-[11px] uppercase tracking-wider mt-1.5" style={{ color: 'var(--px-dim)' }}>confidence</span>
        </div>
      </div>

      {/* Score bars */}
      <div className="grid grid-cols-3 gap-3 md:gap-4 max-w-lg">
        <ScoreBar label="Technical" score={result.scores.technical} />
        <ScoreBar label="Sentiment" score={result.scores.sentiment} />
        <ScoreBar label="Macro"     score={result.scores.macro} />
      </div>

      {/* Suggested */}
      <div className="mt-5 pt-4" style={{ borderTop: '2px solid var(--px-border)' }}>
        <p className="text-sm leading-relaxed" style={{ color: 'var(--px-text)' }}>
          <span className="font-head text-[11px] uppercase tracking-wide mr-2" style={{ color: 'var(--px-dim)' }}>Suggested</span>
          {result.suggested_action}
        </p>
      </div>
    </div>
  )
}
