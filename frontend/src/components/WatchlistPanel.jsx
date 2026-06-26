import { useEffect, useState } from 'react'
import { getWatchlist, removeFromWatchlist } from '../api'

const VERDICT_COLOR = {
  'BUY':          'text-emerald-400',
  'WAIT':         'text-amber-400',
  'SELL / AVOID': 'text-red-400',
}

export default function WatchlistPanel({ onClose, onSelect }) {
  const [items, setItems] = useState([])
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
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/60 z-40" onClick={onClose} />

      {/* Drawer — full screen on mobile, 320px on md+ */}
      <div className="fixed right-0 top-0 h-full w-full md:w-80 bg-[#0a1120] border-l border-slate-800/80
                      z-50 flex flex-col shadow-2xl animate-slide-in-right">
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-slate-800/80">
          <h2 className="font-semibold text-white">Watchlist</h2>
          <button
            onClick={onClose}
            className="flex items-center justify-center w-10 h-10 text-slate-500
                       hover:text-white active:text-white transition-colors cursor-pointer rounded-lg
                       hover:bg-slate-800"
            aria-label="Close"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3">
          {loading && (
            <p className="text-center text-slate-500 text-sm mt-8">Loading…</p>
          )}

          {!loading && !items.length && (
            <div className="text-center text-slate-500 text-sm mt-12 px-6">
              <p className="text-4xl mb-3 text-slate-700">☆</p>
              <p className="text-slate-400">No tickers watched yet.</p>
              <p className="text-xs mt-1 text-slate-600">Tap ☆ Watch on any analysis.</p>
            </div>
          )}

          {!loading && items.map(item => (
            <div
              key={item.ticker}
              onClick={() => onSelect(item.ticker)}
              className="flex items-center justify-between px-3 py-3.5 rounded-xl
                         hover:bg-slate-800/60 active:bg-slate-800 cursor-pointer
                         border border-transparent hover:border-slate-700/60
                         transition-colors mb-1 min-h-[56px]"
            >
              <div className="min-w-0 flex-1 mr-2">
                <span className="font-mono font-semibold text-white truncate block">{item.ticker}</span>
                {item.latest_signal ? (
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className={`text-xs font-medium truncate ${VERDICT_COLOR[item.latest_signal.verdict] ?? 'text-slate-400'}`}>
                      {item.latest_signal.verdict}
                    </span>
                    <span className="text-xs text-slate-600 font-mono shrink-0">
                      {Math.round(item.latest_signal.composite_score * 100)}%
                    </span>
                  </div>
                ) : (
                  <p className="text-xs text-slate-600 mt-0.5">No signal yet</p>
                )}
              </div>

              <button
                onClick={(e) => remove(item.ticker, e)}
                className="flex items-center justify-center w-9 h-9 text-slate-700
                           hover:text-red-400 active:text-red-400 transition-colors rounded-lg
                           hover:bg-red-400/10 cursor-pointer"
                title="Remove"
                aria-label={`Remove ${item.ticker}`}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                  <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>
          ))}
        </div>

        <div className="px-4 py-3 border-t border-slate-800/80"
             style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 12px)' }}>
          <p className="text-xs text-slate-700 text-center">Auto-refreshes hourly</p>
        </div>
      </div>
    </>
  )
}
