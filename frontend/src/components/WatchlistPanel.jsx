import { useEffect, useState } from 'react'
import { getWatchlist, removeFromWatchlist } from '../api'

const VERDICT_COLOR = {
  'BUY':          '#A7F070',
  'WAIT':         '#FFCD75',
  'SELL / AVOID': '#B13E53',
}

export default function WatchlistPanel({ onClose, onSelect }) {
  const [items, setItems]     = useState([])
  const [loading, setLoading] = useState(true)

  const reload = () => {
    setLoading(true)
    getWatchlist()
      .then(setItems)
      .catch(() => setItems([]))
      .finally(() => setLoading(false))
  }

  useEffect(() => { reload() }, [])

  const remove = async (ticker, e) => {
    e.stopPropagation()
    await removeFromWatchlist(ticker).catch(() => {})
    reload()
  }

  return (
    <>
      <div className="fixed inset-0 z-40" style={{ background: 'rgba(26,28,44,0.8)' }} onClick={onClose} />

      <div className="fixed right-0 top-0 h-full w-full md:w-80 z-50 flex flex-col animate-slide-in-right"
           style={{ background: 'var(--px-bg)', borderLeft: '2px solid var(--px-border)' }}>
        <div className="flex items-center justify-between px-4 py-4" style={{ borderBottom: '2px solid var(--px-border)' }}>
          <h2 className="font-pixel text-xs" style={{ color: 'var(--px-text)' }}>WATCHLIST</h2>
          <button onClick={onClose}
            className="flex items-center justify-center w-10 h-10 transition-none cursor-pointer"
            style={{ color: 'var(--px-muted)' }}
            onMouseEnter={e => e.currentTarget.style.color = 'var(--px-red)'}
            onMouseLeave={e => e.currentTarget.style.color = 'var(--px-muted)'}
            aria-label="Close">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="square" shapeRendering="crispEdges">
              <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3">
          {loading && <p className="text-center font-pixel text-[9px] mt-8 cursor-blink" style={{ color: 'var(--px-dim)' }}>LOADING</p>}

          {!loading && !items.length && (
            <div className="text-center mt-12 px-6">
              <p className="text-4xl mb-3" style={{ color: 'var(--px-border)' }}>☆</p>
              <p className="font-pixel text-[9px] leading-relaxed" style={{ color: 'var(--px-muted)' }}>NO TICKERS WATCHED</p>
              <p className="text-base mt-2" style={{ color: 'var(--px-dim)' }}>Tap ☆ on any analysis.</p>
            </div>
          )}

          {!loading && items.map(item => (
            <div key={item.ticker} onClick={() => onSelect(item.ticker)}
              className="flex items-center justify-between px-3 py-3.5 cursor-pointer transition-none mb-1.5 min-h-[56px]"
              style={{ border: '2px solid transparent' }}
              onMouseEnter={e => { e.currentTarget.style.background = 'var(--px-surface)'; e.currentTarget.style.borderColor = 'var(--px-border)' }}
              onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = 'transparent' }}>
              <div className="min-w-0 flex-1 mr-2">
                <span className="font-pixel text-[10px] truncate block" style={{ color: 'var(--px-text)' }}>{item.ticker}</span>
                {item.latest_signal ? (
                  <div className="flex items-center gap-2 mt-1.5">
                    <span className="font-pixel text-[7px] truncate" style={{ color: VERDICT_COLOR[item.latest_signal.verdict] ?? 'var(--px-muted)' }}>
                      {item.latest_signal.verdict}
                    </span>
                    <span className="font-mono text-base shrink-0" style={{ color: 'var(--px-dim)' }}>
                      {Math.round(item.latest_signal.composite_score * 100)}%
                    </span>
                  </div>
                ) : (
                  <p className="text-base mt-1" style={{ color: 'var(--px-dim)' }}>No signal yet</p>
                )}
              </div>

              <button onClick={(e) => remove(item.ticker, e)}
                className="flex items-center justify-center w-9 h-9 transition-none cursor-pointer"
                style={{ color: 'var(--px-dim)' }}
                onMouseEnter={e => e.currentTarget.style.color = 'var(--px-red)'}
                onMouseLeave={e => e.currentTarget.style.color = 'var(--px-dim)'}
                title="Remove" aria-label={`Remove ${item.ticker}`}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="square" shapeRendering="crispEdges">
                  <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>
          ))}
        </div>

        <div className="px-4 py-3" style={{ borderTop: '2px solid var(--px-border)', paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 12px)' }}>
          <p className="text-center font-pixel text-[7px]" style={{ color: 'var(--px-dim)' }}>AUTO-REFRESH HOURLY</p>
        </div>
      </div>
    </>
  )
}
