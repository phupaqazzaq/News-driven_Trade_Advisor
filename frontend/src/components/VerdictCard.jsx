import { useState } from 'react'
import { addToWatchlist, removeFromWatchlist } from '../api'
import MarketBadge from './MarketBadge'
import RankBadge from './RankBadge'

const VERDICT_STYLES = {
  'BUY': {
    border: 'border-emerald-500/60',
    badge: 'bg-emerald-500/15 border-emerald-500/70 text-emerald-300',
    icon: '↑',
    cardGlow: { boxShadow: '0 0 0 1px rgba(34,197,94,0.25), 0 0 40px rgba(34,197,94,0.1)' },
    textGlow: { textShadow: '0 0 18px rgba(34,197,94,0.9), 0 0 36px rgba(34,197,94,0.45)' },
    scoreColor: 'text-emerald-400',
  },
  'WAIT': {
    border: 'border-amber-400/60',
    badge: 'bg-amber-400/15 border-amber-400/70 text-amber-300',
    icon: '—',
    cardGlow: { boxShadow: '0 0 0 1px rgba(245,158,11,0.25), 0 0 32px rgba(245,158,11,0.08)' },
    textGlow: { textShadow: '0 0 14px rgba(245,158,11,0.85)' },
    scoreColor: 'text-amber-400',
  },
  'SELL / AVOID': {
    border: 'border-red-500/60',
    badge: 'bg-red-500/15 border-red-500/70 text-red-300',
    icon: '↓',
    cardGlow: { boxShadow: '0 0 0 1px rgba(239,68,68,0.25), 0 0 32px rgba(239,68,68,0.08)' },
    textGlow: { textShadow: '0 0 14px rgba(239,68,68,0.85)' },
    scoreColor: 'text-red-400',
  },
}

function ScoreBar({ label, score, color }) {
  const pct = Math.round(score * 100)
  return (
    <div>
      <div className="flex justify-between text-xs mb-1.5">
        <span className="text-slate-500">{label}</span>
        <span className={`font-semibold font-mono ${color}`}>{pct}%</span>
      </div>
      <div className="h-2 bg-slate-700/60 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-700 ${
            score >= 0.62 ? 'bg-emerald-500' : score >= 0.42 ? 'bg-amber-400' : 'bg-red-500'
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  )
}

const NO_ANALYST_TYPES = new Set(['ETF', 'MUTUALFUND', 'CRYPTOCURRENCY'])

export default function VerdictCard({ result, onWatchlistChange, rankInfo }) {
  const [watchlisted, setWatchlisted] = useState(false)
  const [wlLoading, setWlLoading] = useState(false)

  const style = VERDICT_STYLES[result.verdict] ?? VERDICT_STYLES['WAIT']
  const currencySymbol = result.currency === 'THB' ? '฿' : result.currency ?? '$'
  const price = result.current_price
    ? `${currencySymbol}${Number(result.current_price).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
    : null

  const toggleWatchlist = async () => {
    setWlLoading(true)
    try {
      if (watchlisted) {
        await removeFromWatchlist(result.ticker)
        setWatchlisted(false)
      } else {
        await addToWatchlist(result.ticker)
        setWatchlisted(true)
      }
      onWatchlistChange?.()
    } catch (_) {}
    setWlLoading(false)
  }

  const noAnalyst = result.analyst && result.analyst.analyst_count === 0 && NO_ANALYST_TYPES.has(result.quote_type)
  const noAnalystLabel = result.quote_type === 'CRYPTOCURRENCY' ? 'Crypto' : 'ETF / Fund'

  return (
    <div
      className={`rounded-2xl border ${style.border} bg-slate-900/85 backdrop-blur-sm p-4 md:p-6`}
      style={style.cardGlow}
    >
      {/* Top row: ticker + watchlist */}
      <div className="flex items-start justify-between gap-3 mb-1">
        <div className="flex items-center gap-2 flex-wrap min-w-0">
          <span className="text-2xl md:text-3xl font-bold font-mono text-white tracking-tight">
            {result.ticker}
          </span>
          <MarketBadge market={result.market} />
          {rankInfo && <RankBadge rank={rankInfo.rank} rankChange={rankInfo.rank_change} />}
          {noAnalyst && (
            <span className="text-xs px-2 py-0.5 rounded border border-slate-600/60 bg-slate-800/60 text-slate-400">
              {noAnalystLabel}
            </span>
          )}
          {result.cached && (
            <span className="text-xs text-slate-600 bg-slate-800 px-2 py-0.5 rounded font-mono">cached</span>
          )}
        </div>

        {/* Watch button — min 44×44 touch target */}
        <button
          onClick={toggleWatchlist}
          disabled={wlLoading}
          title={watchlisted ? 'Remove from watchlist' : 'Add to watchlist'}
          className={`shrink-0 min-w-[44px] min-h-[44px] flex items-center justify-center
                      px-3 rounded-xl text-sm font-medium border transition-colors cursor-pointer
                      ${watchlisted
                        ? 'bg-blue-500/20 border-blue-500/60 text-blue-400 hover:bg-red-500/20 hover:border-red-500/60 hover:text-red-400'
                        : 'bg-slate-800/60 border-slate-700 text-slate-400 hover:border-blue-500/60 hover:text-blue-400'
                      } disabled:opacity-40`}
        >
          {watchlisted ? '★' : '☆'}
        </button>
      </div>

      {/* Name + price */}
      <div className="flex items-baseline gap-2 flex-wrap mb-5">
        <p className="text-slate-400 text-sm leading-snug">
          {result.name}{result.sector ? ` · ${result.sector}` : ''}
        </p>
        {price && (
          <span className="text-white font-mono text-sm font-medium ml-auto shrink-0">{price}</span>
        )}
      </div>

      {/* Verdict + confidence */}
      <div className="flex items-center gap-4 md:gap-6 mb-5 flex-wrap">
        <div
          className={`inline-flex items-center gap-2.5 px-5 py-2.5 rounded-xl border font-black text-2xl md:text-3xl tracking-wide ${style.badge}`}
          style={style.textGlow}
        >
          <span className="text-xl md:text-2xl">{style.icon}</span>
          <span>{result.verdict}</span>
        </div>
        <div className="flex flex-col">
          <span className="text-white font-bold text-2xl md:text-3xl font-mono leading-none">
            {result.confidence_pct}%
          </span>
          <span className="text-slate-500 text-xs uppercase tracking-widest mt-0.5">confidence</span>
        </div>
      </div>

      {/* Score bars */}
      <div className="grid grid-cols-3 gap-3 md:gap-4 max-w-lg">
        <ScoreBar label="Technical" score={result.scores.technical} color="text-blue-400" />
        <ScoreBar label="Sentiment" score={result.scores.sentiment} color="text-purple-400" />
        <ScoreBar label="Macro"     score={result.scores.macro}     color="text-orange-400" />
      </div>

      {/* Suggested action */}
      <div className="mt-4 pt-4 border-t border-slate-700/50">
        <p className="text-sm text-white leading-relaxed">
          <span className="text-slate-400 mr-1.5">Suggested:</span>
          {result.suggested_action}
        </p>
      </div>
    </div>
  )
}
