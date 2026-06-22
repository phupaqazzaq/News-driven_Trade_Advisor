import { useState, useEffect } from 'react'
import { getRankings } from '../api'

const VERDICT_COLOR = {
  'BUY':          'text-emerald-400',
  'WAIT':         'text-amber-400',
  'SELL / AVOID': 'text-red-400',
}

function SkeletonRow() {
  return (
    <tr className="border-b border-slate-800">
      {[40, 80, 160, 60, 60, 50].map((w, i) => (
        <td key={i} className="px-4 py-3">
          <div className="h-3 bg-slate-700 rounded animate-pulse" style={{ width: w }} />
        </td>
      ))}
    </tr>
  )
}

function RankChangeCell({ change }) {
  if (change === 0) return <span className="text-slate-500">─</span>
  const up = change > 0
  return (
    <span className={up ? 'text-emerald-400' : 'text-red-400'}>
      {up ? '▲' : '▼'} {up ? '+' : ''}{change}
    </span>
  )
}

export default function RankingsPage({ onSelectTicker }) {
  const [market, setMarket] = useState('US')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const load = async (m) => {
    setLoading(true)
    setError(null)
    try {
      const result = await getRankings(m, 50)
      setData(result)
    } catch {
      setError('Failed to load rankings.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load(market) }, [market])

  const switchMarket = (m) => {
    if (m === market) return
    setMarket(m)
    setData(null)
  }

  const isEmpty = !loading && !error && data && data.rankings.length === 0

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
        <div>
          <h2 className="text-xl font-bold text-white">Daily Rankings</h2>
          {data?.analyzed_at && (
            <p className="text-xs text-slate-500 mt-0.5">
              {data.hours_ago != null && data.hours_ago < 24
                ? `Updated ${data.hours_ago}h ago`
                : data.hours_ago != null && data.hours_ago >= 24
                ? `⚠ Rankings may be stale (${Math.round(data.hours_ago)}h ago — scheduler may not have run yet)`
                : 'Updated recently'}
            </p>
          )}
        </div>
        {/* Market tabs */}
        <div className="flex rounded-lg overflow-hidden border border-slate-700 text-sm">
          {['US', 'TH'].map(m => (
            <button
              key={m}
              onClick={() => switchMarket(m)}
              className={`px-4 py-1.5 font-medium transition-colors
                ${market === m
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-800 text-slate-400 hover:text-white'}`}
            >
              {m === 'US' ? '🇺🇸 US' : '🇹🇭 Thai SET'}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-5 text-red-400 text-center">
          {error}
        </div>
      )}

      {isEmpty && (
        <div className="text-center py-16 text-slate-500">
          <p className="text-4xl mb-3">📊</p>
          <p className="text-lg">No rankings yet</p>
          <p className="text-sm mt-1">Rankings populate daily at 11:00 UTC. Run manually via the API if needed.</p>
        </div>
      )}

      {!error && !isEmpty && (
        <div className="rounded-xl border border-slate-700 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-800 text-slate-400 text-xs uppercase tracking-wider">
                <th className="px-4 py-3 text-left w-10">#</th>
                <th className="px-4 py-3 text-left">Ticker</th>
                <th className="px-4 py-3 text-left hidden md:table-cell">Name</th>
                <th className="px-4 py-3 text-left">Signal</th>
                <th className="px-4 py-3 text-right">Score</th>
                <th className="px-4 py-3 text-right">Change</th>
              </tr>
            </thead>
            <tbody>
              {loading
                ? Array.from({ length: 10 }, (_, i) => <SkeletonRow key={i} />)
                : data?.rankings.map(row => (
                    <tr
                      key={row.ticker}
                      onClick={() => onSelectTicker(row.ticker)}
                      className="border-b border-slate-800 hover:bg-slate-700/40 cursor-pointer transition-colors"
                    >
                      <td className="px-4 py-3 text-slate-500 font-mono">{row.rank}</td>
                      <td className="px-4 py-3 font-mono font-semibold text-white">{row.ticker}</td>
                      <td className="px-4 py-3 text-slate-400 hidden md:table-cell">—</td>
                      <td className={`px-4 py-3 font-semibold ${VERDICT_COLOR[row.verdict] ?? 'text-slate-300'}`}>
                        {row.verdict}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-slate-300">
                        {Math.round(row.composite_score * 100)}%
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs">
                        <RankChangeCell change={row.rank_change} />
                      </td>
                    </tr>
                  ))
              }
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
