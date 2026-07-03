import { useEffect, useState } from 'react'
import { getWatchlist, removeFromWatchlist } from '../api'

const VERDICT_COLOR = {
  'BUY':          '#3DFFA8',
  'WAIT':         '#45E8E8',
  'SELL / AVOID': '#FF8FA6',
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
      <div className="fixed inset-0 z-40" style={{ background: 'rgba(5,14,10,0.7)', backdropFilter: 'blur(2px)' }} onClick={onClose} />

      <div className="fixed right-0 top-0 h-full w-full md:w-80 z-50 flex flex-col shadow-2xl animate-slide-in-right"
           style={{ background: 'rgba(5,14,10,0.97)', borderLeft: '1px solid var(--bio-border)' }}>
        <div className="flex items-center justify-between px-4 py-3.5" style={{ borderBottom: '1px solid var(--bio-border)' }}>
          <h2 className="font-serif text-lg font-semibold" style={{ color: 'var(--bio-text)' }}>Watchlist</h2>
          <button onClick={onClose}
            className="flex items-center justify-center w-10 h-10 rounded-full transition-colors cursor-pointer"
            style={{ color: 'var(--bio-muted)' }}
            onMouseEnter={e => e.currentTarget.style.color = 'var(--bio-text)'}
            onMouseLeave={e => e.currentTarget.style.color = 'var(--bio-muted)'}
            aria-label="Close">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3">
          {loading && <p className="text-center text-sm mt-8" style={{ color: 'var(--bio-dim)' }}>Loading…</p>}

          {!loading && !items.length && (
            <div className="text-center text-sm mt-12 px-6">
              <p className="text-4xl mb-3" style={{ color: 'var(--bio-border)' }}>☆</p>
              <p className="font-serif italic" style={{ color: 'var(--bio-muted)' }}>No tickers watched yet.</p>
              <p className="text-xs mt-1" style={{ color: 'var(--bio-dim)' }}>Tap ☆ Watch on any analysis.</p>
            </div>
          )}

          {!loading && items.map(item => (
            <div key={item.ticker} onClick={() => onSelect(item.ticker)}
              className="flex items-center justify-between px-3 py-3.5 rounded-[18px_14px_18px_16px] cursor-pointer transition-colors mb-1 min-h-[56px]"
              style={{ border: '1px solid transparent' }}
              onMouseEnter={e => { e.currentTarget.style.background = 'rgba(29,58,43,0.4)'; e.currentTarget.style.borderColor = 'var(--bio-border)' }}
              onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = 'transparent' }}>
              <div className="min-w-0 flex-1 mr-2">
                <span className="font-mono font-semibold truncate block" style={{ color: 'var(--bio-text)' }}>{item.ticker}</span>
                {item.latest_signal ? (
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-xs font-medium truncate" style={{ color: VERDICT_COLOR[item.latest_signal.verdict] ?? 'var(--bio-muted)' }}>
                      {item.latest_signal.verdict}
                    </span>
                    <span className="text-xs font-mono shrink-0" style={{ color: 'var(--bio-dim)' }}>
                      {Math.round(item.latest_signal.composite_score * 100)}%
                    </span>
                  </div>
                ) : (
                  <p className="text-xs mt-0.5" style={{ color: 'var(--bio-dim)' }}>No signal yet</p>
                )}
              </div>

              <button onClick={(e) => remove(item.ticker, e)}
                className="flex items-center justify-center w-9 h-9 rounded-full transition-colors cursor-pointer"
                style={{ color: 'var(--bio-dim)' }}
                onMouseEnter={e => e.currentTarget.style.color = '#FF8FA6'}
                onMouseLeave={e => e.currentTarget.style.color = 'var(--bio-dim)'}
                title="Remove" aria-label={`Remove ${item.ticker}`}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                  <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>
          ))}
        </div>

        <div className="px-4 py-3" style={{ borderTop: '1px solid var(--bio-border)', paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 12px)' }}>
          <p className="text-xs text-center font-serif italic" style={{ color: 'var(--bio-dim)' }}>Auto-refreshes hourly</p>
        </div>
      </div>
    </>
  )
}
