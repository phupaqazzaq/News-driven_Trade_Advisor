import { useState } from 'react'
import { addToWatchlist, removeFromWatchlist } from '../api'
import MarketBadge from './MarketBadge'
import RankBadge from './RankBadge'

const VERDICT_STYLES = {
  'BUY': {
    accent: '#34F5A0', glowClass: 'glow-green',
    badgeBg: 'rgba(52,245,160,0.1)', badgeBorder: 'rgba(52,245,160,0.5)', badgeText: '#34F5A0',
    icon: '↑',
    cardGlow: { boxShadow: '0 0 0 1px rgba(52,245,160,0.25), 0 0 50px rgba(52,245,160,0.12)' },
    aura: 'rgba(52,245,160,0.22)',
  },
  'WAIT': {
    accent: '#3DE0E0', glowClass: 'glow-cyan',
    badgeBg: 'rgba(61,224,224,0.1)', badgeBorder: 'rgba(61,224,224,0.5)', badgeText: '#3DE0E0',
    icon: '~',
    cardGlow: { boxShadow: '0 0 0 1px rgba(61,224,224,0.22), 0 0 40px rgba(61,224,224,0.1)' },
    aura: 'rgba(61,224,224,0.18)',
  },
  'SELL / AVOID': {
    accent: '#FF8FA0', glowClass: 'glow-pink',
    badgeBg: 'rgba(255,143,160,0.1)', badgeBorder: 'rgba(255,143,160,0.5)', badgeText: '#FF8FA0',
    icon: '↓',
    cardGlow: { boxShadow: '0 0 0 1px rgba(255,143,160,0.22), 0 0 40px rgba(255,143,160,0.1)' },
    aura: 'rgba(255,143,160,0.18)',
  },
}

function ScoreBar({ label, score }) {
  const pct  = Math.round(score * 100)
  const fill = score >= 0.62 ? '#34F5A0' : score >= 0.42 ? '#3DE0E0' : '#FF8FA0'
  return (
    <div>
      <div className="flex justify-between text-xs mb-1.5">
        <span style={{ color: 'var(--bio-dim)' }}>{label}</span>
        <span className="font-semibold font-mono" style={{ color: fill }}>{pct}%</span>
      </div>
      <div className="h-2 rounded-full overflow-hidden" style={{ background: 'rgba(30,58,44,0.8)' }}>
        <div className="h-full rounded-full transition-all duration-700"
             style={{ width: `${pct}%`, background: fill, boxShadow: `0 0 10px ${fill}80` }} />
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
    <div className="relative rounded-[28px] p-4 md:p-6 backdrop-blur-sm overflow-hidden"
         style={{ background: 'rgba(14,28,22,0.85)', ...style.cardGlow }}>

      {/* Breathing organic aura, top-right cell */}
      <div className="absolute pointer-events-none"
           style={{
             top: '-60px', right: '-60px', width: 220, height: 220,
             background: style.aura, filter: 'blur(50px)',
             borderRadius: '42% 58% 63% 37% / 41% 44% 56% 59%',
             animation: 'glowPulse 5s var(--morph-ease) infinite, blobMorph 14s var(--morph-ease) infinite',
           }} />

      <div className="relative">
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
              ? { background: 'rgba(52,245,160,0.15)', border: '1px solid rgba(52,245,160,0.5)', color: 'var(--bio-green)' }
              : { background: 'rgba(30,58,44,0.5)', border: '1px solid var(--bio-border)', color: 'var(--bio-muted)' }}>
            {watchlisted ? '★' : '☆'}
          </button>
        </div>

        {/* Name + price */}
        <div className="flex items-baseline gap-2 flex-wrap mb-5">
          <p className="text-sm leading-snug" style={{ color: 'var(--bio-muted)' }}>
            {result.name}{result.sector ? ` · ${result.sector}` : ''}
          </p>
          {price && <span className="font-mono text-sm font-medium ml-auto shrink-0" style={{ color: 'var(--bio-text)' }}>{price}</span>}
        </div>

        {/* Verdict + confidence */}
        <div className="flex items-center gap-4 md:gap-6 mb-5 flex-wrap">
          <div className={`inline-flex items-center gap-2.5 px-5 py-2.5 rounded-2xl font-black text-2xl md:text-3xl tracking-wide animate-breathe ${style.glowClass}`}
               style={{ background: style.badgeBg, border: `1px solid ${style.badgeBorder}`, color: style.badgeText }}>
            <span className="text-xl md:text-2xl">{style.icon}</span>
            <span>{result.verdict}</span>
          </div>
          <div className="flex flex-col">
            <span className="font-bold text-2xl md:text-3xl font-mono leading-none" style={{ color: 'var(--bio-text)' }}>
              {result.confidence_pct}%
            </span>
            <span className="text-xs uppercase tracking-widest mt-0.5" style={{ color: 'var(--bio-dim)' }}>confidence</span>
          </div>
        </div>

        {/* Score bars */}
        <div className="grid grid-cols-3 gap-3 md:gap-4 max-w-lg">
          <ScoreBar label="Technical" score={result.scores.technical} />
          <ScoreBar label="Sentiment" score={result.scores.sentiment} />
          <ScoreBar label="Macro"     score={result.scores.macro} />
        </div>

        {/* Suggested */}
        <div className="mt-4 pt-4" style={{ borderTop: '1px solid var(--bio-border)' }}>
          <p className="text-sm leading-relaxed" style={{ color: 'var(--bio-text)' }}>
            <span className="mr-1.5" style={{ color: 'var(--bio-muted)' }}>Suggested:</span>
            {result.suggested_action}
          </p>
        </div>
      </div>
    </div>
  )
}
