import { useEffect, useState } from 'react'
import { getWatchlist, removeFromWatchlist } from '../api'

const VERDICT_COLOR = {
  'BUY':          '#05FFA1',
  'WAIT':         '#B967FF',
  'SELL / AVOID': '#FF355E',
}

export default function WatchlistPanel({ onClose, onSelect }) {
  const [items, setItems]   = useState([])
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
      <div className="fixed inset-0 z-40" style={{ background: 'rgba(13,0,21,0.7)', backdropFilter: 'blur(2px)' }}
           onClick={onClose} />

      <div className="fixed right-0 top-0 h-full w-full md:w-80 z-50 flex flex-col shadow-2xl animate-slide-in-right"
           style={{ background: 'rgba(13,0,21,0.97)', borderLeft: '1px solid rgba(185,103,255,0.25)' }}>

        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3.5"
             style={{ borderBottom: '1px solid rgba(185,103,255,0.2)' }}>
          <h2 className="font-pixel text-[10px] tracking-widest" style={{ color: '#FF71CE' }}>WATCHLIST</h2>
          <button onClick={onClose}
            className="flex items-center justify-center w-10 h-10 rounded-lg transition-colors cursor-pointer"
            style={{ color: 'rgba(185,103,255,0.4)' }}
            onMouseEnter={e => e.currentTarget.style.color = '#FF71CE'}
            onMouseLeave={e => e.currentTarget.style.color = 'rgba(185,103,255,0.4)'}
            aria-label="Close">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3">
          {loading && (
            <p className="text-center text-sm mt-8" style={{ color: 'rgba(185,103,255,0.4)' }}>Loading…</p>
          )}

          {!loading && !items.length && (
            <div className="text-center text-sm mt-12 px-6">
              <p className="text-4xl mb-3" style={{ color: 'rgba(185,103,255,0.3)' }}>☆</p>
              <p style={{ color: 'rgba(185,103,255,0.5)' }}>No tickers watched yet.</p>
              <p className="text-xs mt-1" style={{ color: 'rgba(185,103,255,0.3)' }}>
                Tap ☆ Watch on any analysis.
              </p>
            </div>
          )}

          {!loading && items.map(item => (
            <div key={item.ticker} onClick={() => onSelect(item.ticker)}
              className="flex items-center justify-between px-3 py-3.5 rounded-xl cursor-pointer
                         transition-colors mb-1 min-h-[56px]"
              style={{ border: '1px solid transparent' }}
              onMouseEnter={e => { e.currentTarget.style.background = 'rgba(185,103,255,0.06)'; e.currentTarget.style.borderColor = 'rgba(185,103,255,0.2)' }}
              onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = 'transparent' }}>

              <div className="min-w-0 flex-1 mr-2">
                <span className="font-mono font-semibold text-white truncate block">{item.ticker}</span>
                {item.latest_signal ? (
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-xs font-medium truncate"
                          style={{ color: VERDICT_COLOR[item.latest_signal.verdict] ?? 'rgba(185,103,255,0.6)' }}>
                      {item.latest_signal.verdict}
                    </span>
                    <span className="text-xs font-mono shrink-0" style={{ color: 'rgba(185,103,255,0.35)' }}>
                      {Math.round(item.latest_signal.composite_score * 100)}%
                    </span>
                  </div>
                ) : (
                  <p className="text-xs mt-0.5" style={{ color: 'rgba(185,103,255,0.3)' }}>No signal yet</p>
                )}
              </div>

              <button onClick={(e) => remove(item.ticker, e)}
                className="flex items-center justify-center w-9 h-9 rounded-lg transition-colors cursor-pointer"
                style={{ color: 'rgba(185,103,255,0.3)' }}
                onMouseEnter={e => { e.currentTarget.style.color = '#FF355E'; e.currentTarget.style.background = 'rgba(255,53,94,0.1)' }}
                onMouseLeave={e => { e.currentTarget.style.color = 'rgba(185,103,255,0.3)'; e.currentTarget.style.background = 'transparent' }}
                title="Remove" aria-label={`Remove ${item.ticker}`}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                  <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>
          ))}
        </div>

        <div className="px-4 py-3" style={{ borderTop: '1px solid rgba(185,103,255,0.15)', paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 12px)' }}>
          <p className="text-xs text-center" style={{ color: 'rgba(185,103,255,0.25)' }}>Auto-refreshes hourly</p>
        </div>
      </div>
    </>
  )
}
