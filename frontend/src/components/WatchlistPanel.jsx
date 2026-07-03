import { useEffect, useState } from 'react'
import { getWatchlist, removeFromWatchlist } from '../api'

const VERDICT_COLOR = {
  'BUY':          '#05FFA1',
  'WAIT':         '#01CDFE',
  'SELL / AVOID': '#FF355E',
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
      <div className="fixed inset-0 z-40" style={{ background: 'rgba(13,0,21,0.75)', backdropFilter: 'blur(2px)' }} onClick={onClose} />

      <div className="fixed right-0 top-0 h-full w-full md:w-80 z-50 flex flex-col shadow-2xl animate-slide-in-right"
           style={{ background: 'rgba(13,0,21,0.97)', borderLeft: '1px solid rgba(185,103,255,0.25)' }}>
        <div className="flex items-center justify-between px-4 py-3.5" style={{ borderBottom: '1px solid rgba(185,103,255,0.2)' }}>
          <h2 className="font-script text-2xl" style={{ color: '#FF71CE', textShadow: '0 0 12px rgba(255,113,206,0.7)' }}>
            Watchlist
          </h2>
          <button onClick={onClose}
            className="flex items-center justify-center w-10 h-10 rounded-full transition-colors cursor-pointer"
            style={{ color: 'rgba(185,103,255,0.6)' }}
            onMouseEnter={e => e.currentTarget.style.color = '#FF71CE'}
            onMouseLeave={e => e.currentTarget.style.color = 'rgba(185,103,255,0.6)'}
            aria-label="Close">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3">
          {loading && <p className="text-center text-sm mt-8" style={{ color: 'rgba(185,103,255,0.45)' }}>Loading…</p>}

          {!loading && !items.length && (
            <div className="text-center text-sm mt-12 px-6">
              <p className="text-4xl mb-3" style={{ color: 'rgba(185,103,255,0.3)' }}>☆</p>
              <p style={{ color: 'rgba(185,103,255,0.65)' }}>No tickers watched yet.</p>
              <p className="text-xs mt-1" style={{ color: 'rgba(185,103,255,0.4)' }}>Tap ☆ Watch on any analysis.</p>
            </div>
          )}

          {!loading && items.map(item => (
            <div key={item.ticker} onClick={() => onSelect(item.ticker)}
              className="flex items-center justify-between px-3 py-3.5 rounded-xl cursor-pointer transition-colors mb-1 min-h-[56px]"
              style={{ border: '1px solid transparent' }}
              onMouseEnter={e => { e.currentTarget.style.background = 'rgba(185,103,255,0.07)'; e.currentTarget.style.borderColor = 'rgba(185,103,255,0.25)' }}
              onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = 'transparent' }}>
              <div className="min-w-0 flex-1 mr-2">
                <span className="font-mono font-semibold truncate block text-white">{item.ticker}</span>
                {item.latest_signal ? (
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-xs font-bold uppercase truncate" style={{ color: VERDICT_COLOR[item.latest_signal.verdict] ?? 'rgba(185,103,255,0.6)' }}>
                      {item.latest_signal.verdict}
                    </span>
                    <span className="text-xs font-mono shrink-0" style={{ color: 'rgba(185,103,255,0.45)' }}>
                      {Math.round(item.latest_signal.composite_score * 100)}%
                    </span>
                  </div>
                ) : (
                  <p className="text-xs mt-0.5" style={{ color: 'rgba(185,103,255,0.4)' }}>No signal yet</p>
                )}
              </div>

              <button onClick={(e) => remove(item.ticker, e)}
                className="flex items-center justify-center w-9 h-9 rounded-full transition-colors cursor-pointer"
                style={{ color: 'rgba(185,103,255,0.4)' }}
                onMouseEnter={e => e.currentTarget.style.color = '#FF355E'}
                onMouseLeave={e => e.currentTarget.style.color = 'rgba(185,103,255,0.4)'}
                title="Remove" aria-label={`Remove ${item.ticker}`}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                  <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>
          ))}
        </div>

        <div className="px-4 py-3" style={{ borderTop: '1px solid rgba(185,103,255,0.2)', paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 12px)' }}>
          <p className="text-xs text-center" style={{ color: 'rgba(185,103,255,0.4)' }}>Auto-refreshes hourly</p>
        </div>
      </div>
    </>
  )
}
