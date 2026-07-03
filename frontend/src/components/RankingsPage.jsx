import { useState, useEffect, useRef } from 'react'
import { getRankings, triggerRankingsRun } from '../api'

const VERDICT_COLOR = {
  'BUY':          '#A7F070',
  'WAIT':         '#FFCD75',
  'SELL / AVOID': '#B13E53',
}

function SkeletonRow() {
  return (
    <tr style={{ borderBottom: '2px solid rgba(86,108,134,0.3)' }}>
      {[40, 80, 160, 60, 60].map((w, i) => (
        <td key={i} className="px-4 py-3.5">
          <div className="h-3" style={{ width: w, background: 'var(--px-border)', opacity: 0.6 }} />
        </td>
      ))}
    </tr>
  )
}

function SkeletonCard() {
  return (
    <div className="flex items-center justify-between p-4 pixel-box" style={{ background: 'var(--px-surface)' }}>
      <div className="flex items-center gap-3">
        <div className="w-6 h-3" style={{ background: 'var(--px-border)', opacity: 0.6 }} />
        <div className="space-y-1.5">
          <div className="w-16 h-3.5" style={{ background: 'var(--px-border)', opacity: 0.6 }} />
          <div className="w-10 h-2.5" style={{ background: 'var(--px-border)', opacity: 0.4 }} />
        </div>
      </div>
      <div className="w-8 h-3" style={{ background: 'var(--px-border)', opacity: 0.4 }} />
    </div>
  )
}

function RankChangeCell({ change }) {
  if (change === 0) return <span style={{ color: 'var(--px-dim)' }}>=</span>
  const up = change > 0
  return (
    <span style={{ color: up ? '#A7F070' : '#B13E53' }}>
      {up ? '▲' : '▼'} {up ? '+' : ''}{change}
    </span>
  )
}

export default function RankingsPage({ onSelectTicker }) {
  const [market, setMarket]       = useState('US')
  const [data, setData]           = useState(null)
  const [loading, setLoading]     = useState(false)
  const [error, setError]         = useState(null)
  const [running, setRunning]     = useState(false)
  const [countdown, setCountdown] = useState(0)
  const countdownRef              = useRef(null)

  const load = async (m) => {
    setLoading(true); setError(null)
    try { setData(await getRankings(m, 50)) }
    catch { setError('Failed to load rankings.') }
    finally { setLoading(false) }
  }

  useEffect(() => { load(market) }, [market])

  const switchMarket = (m) => { if (m !== market) { setMarket(m); setData(null) } }

  const triggerRun = async () => {
    setRunning(true); setCountdown(75)
    try { await triggerRankingsRun('ALL') } catch {}
    clearInterval(countdownRef.current)
    countdownRef.current = setInterval(() => {
      setCountdown(c => {
        if (c <= 1) { clearInterval(countdownRef.current); setRunning(false); load(market); return 0 }
        return c - 1
      })
    }, 1000)
  }

  useEffect(() => () => clearInterval(countdownRef.current), [])

  const isEmpty = !loading && !error && data && data.rankings.length === 0

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
        <div>
          <h2 className="font-pixel text-sm md:text-base" style={{ color: 'var(--px-text)' }}>DAILY RANKINGS</h2>
          {data?.analyzed_at && !isEmpty && (
            <p className="text-xs mt-1.5" style={{ color: 'var(--px-dim)' }}>
              {data.hours_ago != null && data.hours_ago < 24
                ? `Updated ${data.hours_ago}h ago`
                : `! Stale — last run ${Math.round(data.hours_ago)}h ago`}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button onClick={triggerRun} disabled={running}
            className="font-head text-xs px-3 py-2 min-h-[44px] transition-none flex items-center gap-1.5 cursor-pointer"
            style={running
              ? { border: '2px solid var(--px-border)', color: 'var(--px-dim)', cursor: 'not-allowed' }
              : { border: '2px solid var(--px-border)', color: 'var(--px-muted)', background: 'var(--px-surface)' }}>
            {running ? `${countdown}s` : 'RUN NOW'}
          </button>

          <div className="flex" style={{ border: '2px solid var(--px-border)' }}>
            {['US', 'TH'].map(m => (
              <button key={m} onClick={() => switchMarket(m)}
                className="font-head text-xs px-4 py-2 min-h-[44px] transition-none cursor-pointer"
                style={market === m
                  ? { background: 'var(--px-blue)', color: 'var(--px-bg)' }
                  : { background: 'var(--px-surface)', color: 'var(--px-muted)' }}>
                {m === 'US' ? '🇺🇸 US' : '🇹🇭 SET'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {running && (
        <div className="mb-4 px-4 py-3 pixel-box" style={{ background: 'var(--px-surface)', borderColor: 'var(--px-blue)' }}>
          <span className="font-head text-sm cursor-blink" style={{ color: 'var(--px-cyan)' }}>RUNNING ANALYSIS ~60s</span>
        </div>
      )}

      {error && (
        <div className="pixel-box p-5 text-center" style={{ background: 'var(--px-surface)', borderColor: 'var(--px-red)' }}>
          <span className="font-head text-sm" style={{ color: 'var(--px-red)' }}>{error}</span>
        </div>
      )}

      {isEmpty && !running && (
        <div className="flex justify-center mt-8">
          <div className="w-full max-w-md px-8 py-10 pixel-box text-center" style={{ background: 'var(--px-surface)' }}>
            <p className="text-5xl mb-4">🕹️</p>
            <p className="font-pixel text-sm mb-3" style={{ color: 'var(--px-text)' }}>NO RANKINGS YET</p>
            <p className="text-sm leading-relaxed mb-6" style={{ color: 'var(--px-muted)' }}>
              Rankings run daily at <span style={{ color: 'var(--px-text)' }}>11:00 UTC</span>.<br/>
              Hit <span style={{ color: 'var(--px-text)' }}>RUN NOW</span> to compute them immediately.
            </p>
            <button onClick={triggerRun} disabled={running}
              className="inline-flex items-center gap-2 px-5 py-3 font-head text-sm transition-none cursor-pointer pixel-box"
              style={{ background: 'var(--px-blue)', color: 'var(--px-bg)', borderColor: 'var(--px-cyan)' }}>
              ▶ RUN NOW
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
                    className="flex items-center justify-between p-4 pixel-box cursor-pointer transition-none"
                    style={{ background: 'var(--px-surface)' }}>
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-base font-semibold w-6 text-right shrink-0"
                            style={{ color: row.rank <= 3 ? 'var(--px-yellow)' : 'var(--px-dim)' }}>{row.rank}</span>
                      <div>
                        <span className="font-mono font-bold text-base" style={{ color: 'var(--px-text)' }}>{row.ticker}</span>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="font-head text-[10px]" style={{ color: VERDICT_COLOR[row.verdict] ?? 'var(--px-muted)' }}>
                            {row.verdict}
                          </span>
                          <span className="font-mono text-xs" style={{ color: 'var(--px-dim)' }}>
                            {Math.round(row.composite_score * 100)}%
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-sm"><RankChangeCell change={row.rank_change} /></span>
                      <span className="font-head text-sm" style={{ color: 'var(--px-dim)' }}>{'>'}</span>
                    </div>
                  </div>
                ))
            }
          </div>

          {/* Desktop/tablet: table */}
          <div className="hidden md:block pixel-box overflow-hidden" style={{ background: 'var(--px-surface)' }}>
            <table className="w-full">
              <thead>
                <tr className="font-head text-[11px]" style={{ background: 'var(--px-raised)', color: 'var(--px-muted)' }}>
                  <th className="px-4 py-3 text-left w-10">#</th>
                  <th className="px-4 py-3 text-left">TICKER</th>
                  <th className="px-4 py-3 text-left">SIGNAL</th>
                  <th className="px-4 py-3 text-right">SCORE</th>
                  <th className="px-4 py-3 text-right">CHG</th>
                </tr>
              </thead>
              <tbody>
                {loading
                  ? Array.from({ length: 10 }, (_, i) => <SkeletonRow key={i} />)
                  : data?.rankings.map(row => (
                      <tr key={row.ticker} onClick={() => onSelectTicker(row.ticker)}
                        className="cursor-pointer transition-none"
                        style={{ borderBottom: '2px solid rgba(86,108,134,0.3)' }}
                        onMouseEnter={e => e.currentTarget.style.background = 'var(--px-raised)'}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                        <td className="px-4 py-3.5 font-mono text-sm font-semibold"
                            style={{ color: row.rank <= 3 ? 'var(--px-yellow)' : 'var(--px-dim)' }}>{row.rank}</td>
                        <td className="px-4 py-3.5 font-mono font-bold text-sm" style={{ color: 'var(--px-text)' }}>{row.ticker}</td>
                        <td className="px-4 py-3.5 font-head text-[11px]" style={{ color: VERDICT_COLOR[row.verdict] ?? 'var(--px-text)' }}>
                          {row.verdict}
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono text-sm" style={{ color: 'var(--px-muted)' }}>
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
