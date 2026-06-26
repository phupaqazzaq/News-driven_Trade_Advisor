import { useState, useEffect, useRef } from 'react'
import { getRankings, triggerRankingsRun } from '../api'

const VERDICT_COLOR = {
  'BUY':          '#05FFA1',
  'WAIT':         '#B967FF',
  'SELL / AVOID': '#FF355E',
}

function SkeletonRow() {
  return (
    <tr>
      {[40, 80, 160, 60, 60].map((w, i) => (
        <td key={i} className="px-4 py-3.5"
            style={{ borderBottom: '1px solid rgba(185,103,255,0.08)' }}>
          <div className="h-3 rounded animate-pulse" style={{ width: w, background: 'rgba(185,103,255,0.12)' }} />
        </td>
      ))}
    </tr>
  )
}

function SkeletonCard() {
  return (
    <div className="flex items-center justify-between p-4 rounded-xl"
         style={{ background: 'rgba(19,0,40,0.6)', border: '1px solid rgba(185,103,255,0.12)' }}>
      <div className="flex items-center gap-3">
        <div className="w-6 h-3 rounded animate-pulse" style={{ background: 'rgba(185,103,255,0.15)' }} />
        <div className="space-y-1.5">
          <div className="w-16 h-3.5 rounded animate-pulse" style={{ background: 'rgba(185,103,255,0.15)' }} />
          <div className="w-10 h-2.5 rounded animate-pulse" style={{ background: 'rgba(185,103,255,0.1)' }} />
        </div>
      </div>
      <div className="w-8 h-3 rounded animate-pulse" style={{ background: 'rgba(185,103,255,0.1)' }} />
    </div>
  )
}

function RankChangeCell({ change }) {
  if (change === 0) return <span style={{ color: 'rgba(185,103,255,0.25)' }}>─</span>
  const up = change > 0
  return (
    <span style={{ color: up ? '#05FFA1' : '#FF355E' }}>
      {up ? '▲' : '▼'} {up ? '+' : ''}{change}
    </span>
  )
}

export default function RankingsPage({ onSelectTicker }) {
  const [market, setMarket]     = useState('US')
  const [data, setData]         = useState(null)
  const [loading, setLoading]   = useState(false)
  const [error, setError]       = useState(null)
  const [running, setRunning]   = useState(false)
  const [countdown, setCountdown] = useState(0)
  const countdownRef            = useRef(null)

  const load = async (m) => {
    setLoading(true); setError(null)
    try { const r = await getRankings(m, 50); setData(r) }
    catch { setError('Failed to load rankings.') }
    finally { setLoading(false) }
  }

  useEffect(() => { load(market) }, [market])

  const switchMarket = (m) => {
    if (m === market) return
    setMarket(m); setData(null)
  }

  const triggerRun = async () => {
    setRunning(true); setCountdown(75)
    try { await triggerRankingsRun('ALL') } catch {}
    clearInterval(countdownRef.current)
    countdownRef.current = setInterval(() => {
      setCountdown(c => {
        if (c <= 1) {
          clearInterval(countdownRef.current)
          setRunning(false); load(market); return 0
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
            <p className="text-xs mt-0.5" style={{ color: 'rgba(185,103,255,0.4)' }}>
              {data.hours_ago != null && data.hours_ago < 24
                ? `Updated ${data.hours_ago}h ago`
                : `⚠ Stale — last run ${Math.round(data.hours_ago)}h ago`}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button onClick={triggerRun} disabled={running}
            className="text-sm px-3 py-2 min-h-[44px] rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
            style={running
              ? { border: '1px solid rgba(185,103,255,0.15)', color: 'rgba(185,103,255,0.3)', cursor: 'not-allowed' }
              : { border: '1px solid rgba(185,103,255,0.3)', color: 'rgba(185,103,255,0.6)' }}>
            {running ? (
              <>
                <span className="w-3 h-3 border border-t-vapor-pink rounded-full animate-spin"
                      style={{ borderColor: 'rgba(185,103,255,0.2)', borderTopColor: '#FF71CE' }} />
                {countdown}s
              </>
            ) : '⟳ Run now'}
          </button>

          <div className="flex rounded-xl overflow-hidden text-sm"
               style={{ border: '1px solid rgba(185,103,255,0.25)' }}>
            {['US', 'TH'].map(m => (
              <button key={m} onClick={() => switchMarket(m)}
                className="px-4 py-2 min-h-[44px] font-medium transition-colors cursor-pointer"
                style={market === m
                  ? { background: 'rgba(255,113,206,0.15)', color: '#FF71CE' }
                  : { background: 'rgba(19,0,40,0.8)', color: 'rgba(185,103,255,0.5)' }}>
                {m === 'US' ? '🇺🇸 US' : '🇹🇭 SET'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {running && (
        <div className="mb-4 px-4 py-3 rounded-xl text-sm"
             style={{ border: '1px solid rgba(185,103,255,0.35)', background: 'rgba(185,103,255,0.08)', color: '#B967FF' }}>
          Running full signal analysis — this takes ~60 seconds. Page will refresh automatically.
        </div>
      )}

      {error && (
        <div className="rounded-xl p-5 text-center"
             style={{ background: 'rgba(255,53,94,0.1)', border: '1px solid rgba(255,53,94,0.3)', color: '#FF355E' }}>
          {error}
        </div>
      )}

      {isEmpty && !running && (
        <div className="flex justify-center mt-8">
          <div className="w-full max-w-md px-8 py-10 rounded-2xl backdrop-blur-sm text-center"
               style={{ background: 'rgba(19,0,40,0.8)', border: '1px solid rgba(185,103,255,0.25)' }}>
            <p className="text-4xl mb-4">📊</p>
            <p className="text-xl font-bold text-white mb-2">No rankings yet</p>
            <p className="text-sm leading-relaxed mb-6" style={{ color: 'rgba(185,103,255,0.6)' }}>
              Rankings run daily at <span className="text-white font-semibold">11:00 UTC</span>.<br/>
              Hit <span className="text-white font-semibold">⟳ Run now</span> to compute them immediately.
            </p>
            <button onClick={triggerRun} disabled={running}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-white text-sm font-semibold transition-colors cursor-pointer"
              style={{ background: 'linear-gradient(135deg, #FF71CE, #B967FF)', boxShadow: '0 0 20px rgba(255,113,206,0.3)' }}>
              ⟳ Run now
            </button>
          </div>
        </div>
      )}

      {!error && !isEmpty && (
        <>
          {/* Mobile: card list */}
          <div className="md:hidden space-y-2">
            {loading
              ? Array.from({ length: 10 }, (_, i) => <SkeletonCard key={i} />)
              : data?.rankings.map(row => (
                  <div key={row.ticker} onClick={() => onSelectTicker(row.ticker)}
                    className="flex items-center justify-between p-4 rounded-xl cursor-pointer transition-colors"
                    style={{ background: 'rgba(19,0,40,0.7)', border: '1px solid rgba(185,103,255,0.15)' }}
                    onTouchStart={e => e.currentTarget.style.background = 'rgba(185,103,255,0.08)'}
                    onTouchEnd={e => e.currentTarget.style.background = 'rgba(19,0,40,0.7)'}>
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-sm w-5 text-right shrink-0"
                            style={{ color: 'rgba(185,103,255,0.3)' }}>
                        {row.rank}
                      </span>
                      <div>
                        <span className="font-mono font-semibold text-white text-base">{row.ticker}</span>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-xs font-semibold"
                                style={{ color: VERDICT_COLOR[row.verdict] ?? 'rgba(185,103,255,0.6)' }}>
                            {row.verdict}
                          </span>
                          <span className="text-xs font-mono" style={{ color: 'rgba(185,103,255,0.35)' }}>
                            {Math.round(row.composite_score * 100)}%
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 text-right">
                      <span className="text-xs font-mono"><RankChangeCell change={row.rank_change} /></span>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                           strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
                           style={{ color: 'rgba(185,103,255,0.25)' }}>
                        <polyline points="9 18 15 12 9 6" />
                      </svg>
                    </div>
                  </div>
                ))
            }
          </div>

          {/* Desktop/tablet: table */}
          <div className="hidden md:block rounded-2xl overflow-hidden"
               style={{ border: '1px solid rgba(185,103,255,0.2)' }}>
            <table className="w-full text-sm">
              <thead>
                <tr style={{ background: 'rgba(185,103,255,0.06)', borderBottom: '1px solid rgba(185,103,255,0.15)' }}>
                  {['#', 'Ticker', 'Signal', 'Score', 'Change'].map((h, i) => (
                    <th key={h} className={`px-4 py-3 font-pixel text-[8px] uppercase tracking-widest
                                           ${i >= 3 ? 'text-right' : 'text-left'}`}
                        style={{ color: 'rgba(185,103,255,0.4)' }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading
                  ? Array.from({ length: 10 }, (_, i) => <SkeletonRow key={i} />)
                  : data?.rankings.map(row => (
                      <tr key={row.ticker} onClick={() => onSelectTicker(row.ticker)}
                        className="cursor-pointer transition-colors"
                        style={{ borderBottom: '1px solid rgba(185,103,255,0.08)' }}
                        onMouseEnter={e => e.currentTarget.style.background = 'rgba(185,103,255,0.05)'}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                        <td className="px-4 py-3.5 font-mono"
                            style={{ color: 'rgba(185,103,255,0.35)' }}>{row.rank}</td>
                        <td className="px-4 py-3.5 font-mono font-semibold text-white">{row.ticker}</td>
                        <td className="px-4 py-3.5 font-semibold"
                            style={{ color: VERDICT_COLOR[row.verdict] ?? 'rgba(185,103,255,0.6)' }}>
                          {row.verdict}
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono" style={{ color: 'rgba(1,205,254,0.7)' }}>
                          {Math.round(row.composite_score * 100)}%
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono text-xs">
                          <RankChangeCell change={row.rank_change} />
                        </td>
                      </tr>
                    ))
                }
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}
