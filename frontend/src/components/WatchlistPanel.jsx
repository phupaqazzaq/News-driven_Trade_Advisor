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
      <div
        className="fixed inset-0 bg-black/50 z-40"
        onClick={onClose}
      />

      {/* Drawer */}
      <div className="fixed right-0 top-0 h-full w-full sm:w-80 bg-slate-900 border-l border-slate-700 z-50
                      flex flex-col shadow-2xl animate-slide-in-right">
        <div className="flex items-center justify-between p-4 border-b border-slate-700">
          <h2 className="font-semibold text-white">Watchlist</h2>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white text-xl leading-none"
          >
            ×
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3">
          {loading && (
            <p className="text-center text-slate-500 text-sm mt-8">Loading…</p>
          )}

          {!loading && !items.length && (
            <div className="text-center text-slate-500 text-sm mt-8">
              <p className="text-3xl mb-2">☆</p>
              <p>No tickers watched yet.</p>
              <p className="text-xs mt-1">Click ☆ Watch on any analysis.</p>
            </div>
          )}

          {!loading && items.map(item => (
            <div
              key={item.ticker}
              onClick={() => onSelect(item.ticker)}
              className="flex items-center justify-between p-3 rounded-lg hover:bg-slate-800
                         cursor-pointer border border-transparent hover:border-slate-700
                         transition-colors mb-1"
            >
              <div>
                <span className="font-mono font-semibold text-white">{item.ticker}</span>
                {item.latest_signal ? (
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className={`text-xs font-medium ${VERDICT_COLOR[item.latest_signal.verdict] ?? 'text-slate-400'}`}>
                      {item.latest_signal.verdict}
                    </span>
                    <span className="text-xs text-slate-600">
                      {Math.round(item.latest_signal.composite_score * 100)}%
                    </span>
                  </div>
                ) : (
                  <p className="text-xs text-slate-600 mt-0.5">No signal yet</p>
                )}
              </div>

              <button
                onClick={(e) => remove(item.ticker, e)}
                className="text-slate-600 hover:text-red-400 text-lg transition-colors ml-2"
                title="Remove"
              >
                ×
              </button>
            </div>
          ))}
        </div>

        <div className="p-3 border-t border-slate-700">
          <p className="text-xs text-slate-600 text-center">
            Watchlist tickers auto-refresh hourly
          </p>
        </div>
      </div>
    </>
  )
}
