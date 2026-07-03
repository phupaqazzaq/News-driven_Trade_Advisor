import { useState, useEffect, useRef } from 'react'
import { getRankings, triggerRankingsRun } from '../api'

const VERDICT_COLOR = {
  'BUY':          '#3DFFA8',
  'WAIT':         '#45E8E8',
  'SELL / AVOID': '#FF8FA6',
}

function SkeletonRow() {
  return (
    <tr style={{ borderBottom: '1px solid rgba(29,58,43,0.5)' }}>
      {[40, 80, 160, 60, 60].map((w, i) => (
        <td key={i} className="px-4 py-3.5">
          <div className="h-3 rounded animate-pulse" style={{ width: w, background: 'rgba(29,58,43,0.8)' }} />
        </td>
      ))}
    </tr>
  )
}

function SkeletonCard() {
  return (
    <div className="flex items-center justify-between p-4 rounded-2xl"
         style={{ background: 'rgba(11,25,18,0.6)', border: '1px solid var(--bio-border)' }}>
      <div className="flex items-center gap-3">
        <div className="w-6 h-3 rounded animate-pulse" style={{ background: 'rgba(29,58,43,0.8)' }} />
        <div className="space-y-1.5">
          <div className="w-16 h-3.5 rounded animate-pulse" style={{ background: 'rgba(29,58,43,0.8)' }} />
          <div className="w-10 h-2.5 rounded animate-pulse" style={{ background: 'rgba(29,58,43,0.6)' }} />
        </div>
      </div>
      <div className="w-8 h-3 rounded animate-pulse" style={{ background: 'rgba(29,58,43,0.6)' }} />
    </div>
  )
}

function RankChangeCell({ change }) {
  if (change === 0) return <span style={{ color: 'var(--bio-dim)' }}>─</span>
  const up = change > 0
  return (
    <span style={{ color: up ? '#3DFFA8' : '#FF8FA6' }}>
      {up ? '▲' : '▼'} {up ? '+' : ''}{change}
    </span>
  )
}

function RankNumber({ rank }) {
  if (rank <= 3) {
    return (
      <span className="font-mono font-bold" style={{ color: '#3DFFA8', textShadow: '0 0 10px rgba(61,255,168,0.6)' }}>
        {rank}
      </span>
    )
  }
  return <span className="font-mono" style={{ color: 'var(--bio-dim)' }}>{rank}</span>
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
          <h2 className="font-serif text-2xl font-semibold" style={{ color: 'var(--bio-text)' }}>Daily Rankings</h2>
          {data?.analyzed_at && !isEmpty && (
            <p className="text-xs mt-0.5" style={{ color: 'var(--bio-dim)' }}>
              {data.hours_ago != null && data.hours_ago < 24
                ? `Updated ${data.hours_ago}h ago`
                : `⚠ Stale — last run ${Math.round(data.hours_ago)}h ago`}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button onClick={triggerRun} disabled={running}
            className="text-sm px-3 py-2 min-h-[44px] rounded-full transition-colors flex items-center gap-1.5 cursor-pointer"
            style={running
              ? { border: '1px solid var(--bio-border)', color: 'var(--bio-dim)', cursor: 'not-allowed' }
              : { border: '1px solid var(--bio-border)', color: 'var(--bio-muted)' }}
            onMouseEnter={e => { if (!running) { e.currentTarget.style.borderColor = 'rgba(61,255,168,0.5)'; e.currentTarget.style.color = '#3DFFA8' } }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--bio-border)'; if (!running) e.currentTarget.style.color = 'var(--bio-muted)' }}>
            {running ? (
              <>
                <span className="w-3 h-3 rounded-full animate-spin"
                      style={{ border: '2px solid rgba(61,255,168,0.2)', borderTopColor: '#3DFFA8' }} />
                {countdown}s
              </>
            ) : '⟳ Run now'}
          </button>

          <div className="flex rounded-full overflow-hidden text-sm" style={{ border: '1px solid var(--bio-border)' }}>
            {['US', 'TH'].map(m => (
              <button key={m} onClick={() => switchMarket(m)}
                className="px-4 py-2 min-h-[44px] font-medium transition-colors cursor-pointer"
                style={market === m
                  ? { background: 'rgba(61,255,168,0.12)', color: '#3DFFA8' }
                  : { background: 'rgba(11,25,18,0.6)', color: 'var(--bio-muted)' }}>
                {m === 'US' ? '🇺🇸 US' : '🇹🇭 SET'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {running && (
        <div className="mb-4 px-4 py-3 rounded-2xl text-sm"
             style={{ border: '1px solid rgba(61,255,168,0.3)', background: 'rgba(61,255,168,0.08)', color: '#3DFFA8' }}>
          Running full signal analysis — ~60 seconds. Page will refresh automatically.
        </div>
      )}

      {error && (
        <div className="rounded-2xl p-5 text-center"
             style={{ background: 'rgba(255,143,166,0.08)', border: '1px solid rgba(255,143,166,0.3)', color: '#FF8FA6' }}>
          {error}
        </div>
      )}

      {isEmpty && !running && (
        <div className="flex justify-center mt-8">
          <div className="bio-card w-full max-w-md px-8 py-10 rounded-[36px_28px_38px_30px] text-center">
            <p className="text-4xl mb-4">🌱</p>
            <p className="font-serif text-xl font-semibold mb-2" style={{ color: 'var(--bio-text)' }}>No rankings yet</p>
            <p className="text-sm leading-relaxed mb-6" style={{ color: 'var(--bio-muted)' }}>
              Rankings run daily at <span style={{ color: 'var(--bio-text)', fontWeight: 600 }}>11:00 UTC</span>.<br/>
              Hit <span style={{ color: 'var(--bio-text)', fontWeight: 600 }}>⟳ Run now</span> to compute them immediately.
            </p>
            <button onClick={triggerRun} disabled={running}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold transition-colors cursor-pointer"
              style={{ background: 'linear-gradient(135deg, #3DFFA8, #45E8E8)', color: '#050E0A', boxShadow: '0 0 24px rgba(61,255,168,0.28)' }}>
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
                    className="flex items-center justify-between p-4 rounded-[20px_16px_20px_18px] cursor-pointer transition-colors"
                    style={{ background: 'rgba(11,25,18,0.7)', border: '1px solid var(--bio-border)' }}>
                    <div className="flex items-center gap-3">
                      <span className="text-sm w-5 text-right shrink-0"><RankNumber rank={row.rank} /></span>
                      <div>
                        <span className="font-mono font-semibold text-base" style={{ color: 'var(--bio-text)' }}>{row.ticker}</span>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-xs font-semibold" style={{ color: VERDICT_COLOR[row.verdict] ?? 'var(--bio-muted)' }}>
                            {row.verdict}
                          </span>
                          <span className="text-xs font-mono" style={{ color: 'var(--bio-dim)' }}>
                            {Math.round(row.composite_score * 100)}%
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 text-right">
                      <span className="text-xs font-mono"><RankChangeCell change={row.rank_change} /></span>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'var(--bio-dim)' }}>
                        <polyline points="9 18 15 12 9 6" />
                      </svg>
                    </div>
                  </div>
                ))
            }
          </div>

          {/* Desktop/tablet: table */}
          <div className="hidden md:block rounded-[30px_24px_32px_26px] overflow-hidden" style={{ border: '1px solid var(--bio-border)' }}>
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs uppercase tracking-wider"
                    style={{ background: 'rgba(29,58,43,0.4)', color: 'var(--bio-dim)' }}>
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
                      <tr key={row.ticker} onClick={() => onSelectTicker(row.ticker)}
                        className="cursor-pointer transition-colors"
                        style={{ borderBottom: '1px solid rgba(29,58,43,0.5)' }}
                        onMouseEnter={e => e.currentTarget.style.background = 'rgba(61,255,168,0.04)'}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                        <td className="px-4 py-3.5"><RankNumber rank={row.rank} /></td>
                        <td className="px-4 py-3.5 font-mono font-semibold" style={{ color: 'var(--bio-text)' }}>{row.ticker}</td>
                        <td className="px-4 py-3.5 font-semibold" style={{ color: VERDICT_COLOR[row.verdict] ?? 'var(--bio-text)' }}>
                          {row.verdict}
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono" style={{ color: 'var(--bio-muted)' }}>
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
