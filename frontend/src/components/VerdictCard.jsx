import { useState } from 'react'
import { addToWatchlist, removeFromWatchlist } from '../api'
import MarketBadge from './MarketBadge'
import RankBadge from './RankBadge'

const VERDICT_STYLES = {
  'BUY':         { border: 'border-emerald-500', bg: 'bg-emerald-500/10', text: 'text-emerald-400', badge: 'bg-emerald-500/20 border-emerald-500 text-emerald-300', icon: '↑' },
  'WAIT':        { border: 'border-amber-400',   bg: 'bg-amber-400/10',   text: 'text-amber-400',   badge: 'bg-amber-400/20 border-amber-400 text-amber-300',     icon: '—' },
  'SELL / AVOID':{ border: 'border-red-500',     bg: 'bg-red-500/10',     text: 'text-red-400',     badge: 'bg-red-500/20 border-red-500 text-red-300',           icon: '↓' },
}

function ScoreBar({ label, score, color }) {
  const pct = Math.round(score * 100)
  return (
    <div>
      <div className="flex justify-between text-xs mb-1.5">
        <span className="text-slate-400">{label}</span>
        <span className={`font-semibold ${color}`}>{pct}%</span>
      </div>
      <div className="h-2 bg-slate-700/80 rounded-full overflow-hidden">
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
    <div className={`rounded-xl border ${style.border} bg-slate-900/80 backdrop-blur-sm p-6`}>
      <div className="flex items-start justify-between gap-4">

        {/* Left: ticker info + verdict */}
        <div className="flex-1">
          <div className="flex items-baseline gap-3 mb-1 flex-wrap">
            <span className="text-3xl font-bold font-mono text-white">{result.ticker}</span>
            <MarketBadge market={result.market} />
            {rankInfo && <RankBadge rank={rankInfo.rank} rankChange={rankInfo.rank_change} />}
            {noAnalyst && (
              <span className="text-xs px-2 py-0.5 rounded border border-slate-600 bg-slate-800/60 text-slate-300">
                {noAnalystLabel}
              </span>
            )}
            {price && <span className="text-slate-400 text-sm">{price}</span>}
            {result.cached && (
              <span className="text-xs text-slate-500 bg-slate-800 px-2 py-0.5 rounded">cached</span>
            )}
          </div>
          <p className="text-slate-400 text-sm mb-4">{result.name}{result.sector ? ` · ${result.sector}` : ''}</p>

          <div className="flex items-center gap-4 mb-5">
            <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl border font-black text-2xl tracking-wide ${style.badge}`}>
              <span>{style.icon}</span>
              <span>{result.verdict}</span>
            </div>
            <div>
              <div className="text-white font-bold text-xl">{result.confidence_pct}%</div>
              <div className="text-slate-500 text-xs">confidence</div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 max-w-lg">
            <ScoreBar label="Technical" score={result.scores.technical} color="text-blue-400" />
            <ScoreBar label="Sentiment" score={result.scores.sentiment} color="text-purple-400" />
            <ScoreBar label="Macro" score={result.scores.macro} color="text-orange-400" />
          </div>
        </div>

        {/* Right: watchlist button */}
        <button
          onClick={toggleWatchlist}
          disabled={wlLoading}
          title={watchlisted ? 'Remove from watchlist' : 'Add to watchlist'}
          className={`mt-1 px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors
            ${watchlisted
              ? 'bg-blue-500/20 border-blue-500 text-blue-400 hover:bg-red-500/20 hover:border-red-500 hover:text-red-400'
              : 'bg-slate-700 border-slate-600 text-slate-300 hover:border-blue-500 hover:text-blue-400'
            } disabled:opacity-40`}
        >
          {watchlisted ? '★ Watching' : '☆ Watch'}
        </button>
      </div>

      {/* Suggested action */}
      <div className="mt-5 pt-4 border-t border-slate-700/60">
        <p className="text-sm text-slate-300">
          <span className="text-slate-500 mr-1">Suggested:</span>
          {result.suggested_action}
        </p>
      </div>
    </div>
  )
}
