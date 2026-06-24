import { useState, useEffect, useRef } from 'react'
import { getRankings, triggerRankingsRun } from '../api'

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
  const [running, setRunning] = useState(false)   // job triggered, waiting
  const [countdown, setCountdown] = useState(0)
  const countdownRef = useRef(null)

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

  const triggerRun = async () => {
    setRunning(true)
    setCountdown(75)
    try {
      await triggerRankingsRun('ALL')
    } catch {
      // fire-and-forget — backend accepts it regardless
    }
    // Count down, then reload
    clearInterval(countdownRef.current)
    countdownRef.current = setInterval(() => {
      setCountdown(c => {
        if (c <= 1) {
          clearInterval(countdownRef.current)
          setRunning(false)
          load(market)
          return 0
        }
        return c - 1
      })
    }, 1000)
  }

  useEffect(() => () => clearInterval(countdownRef.current), [])

  const isEmpty = !loading && !error && data && data.rankings.length === 0

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
        <div>
          <h2 className="text-xl font-bold text-white">Daily Rankings</h2>
          {data?.analyzed_at && !isEmpty && (
            <p className="text-xs text-slate-500 mt-0.5">
              {data.hours_ago != null && data.hours_ago < 24
                ? `Updated ${data.hours_ago}h ago`
                : `⚠ Stale — last run ${Math.round(data.hours_ago)}h ago`}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2">
          {/* Run now button */}
          <button
            onClick={triggerRun}
            disabled={running}
            className={`text-sm px-3 py-1.5 rounded-lg border transition-colors flex items-center gap-1.5
              ${running
                ? 'border-slate-700 text-slate-600 cursor-not-allowed'
                : 'border-slate-600 text-slate-400 hover:border-blue-500 hover:text-blue-400'}`}
          >
            {running ? (
              <>
                <span className="w-3 h-3 border border-slate-600 border-t-blue-400 rounded-full animate-spin" />
                Computing… {countdown}s
              </>
            ) : '⟳ Run now'}
          </button>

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
      </div>

      {running && (
        <div className="mb-4 px-4 py-3 rounded-xl border border-blue-500/30 bg-blue-500/10 text-blue-300 text-sm">
          Running full signal analysis on all tickers — this takes ~60 seconds. Page will refresh automatically.
        </div>
      )}

      {error && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-5 text-red-400 text-center">
          {error}
        </div>
      )}

      {isEmpty && !running && (
        <div className="flex justify-center mt-8">
          <div className="w-full max-w-md px-8 py-10 rounded-2xl border border-white/10
                          bg-black/50 backdrop-blur-md text-center">
            <p className="text-5xl mb-4">📊</p>
            <p className="text-xl font-bold text-white mb-2">No rankings yet</p>
            <p className="text-sm text-white leading-relaxed mb-6">
              Rankings run daily at <span className="text-white font-semibold">11:00 UTC</span>.<br/>
              Hit <span className="text-white font-semibold">⟳ Run now</span> to compute them immediately.
            </p>
            <button
              onClick={triggerRun}
              disabled={running}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl
                         bg-blue-600 hover:bg-blue-500 active:bg-blue-700
                         text-white text-sm font-semibold transition-colors"
            >
              ⟳ Run now
            </button>
          </div>
        </div>
      )}

      {!error && !isEmpty && (
        <div className="rounded-xl border border-slate-700 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-800 text-slate-400 text-xs uppercase tracking-wider">
                <th className="px-4 py-3 text-left w-10">#</th>
                <th className="px-4 py-3 text-left">Ticker</th>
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
