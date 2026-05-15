import { useState, useRef, useEffect } from 'react'

const SUGGESTIONS = ['SPY', 'QQQ', 'AAPL', 'TSLA', 'NVDA', 'BTC-USD', 'AMZN', 'MSFT']

export default function TickerSearch({ onAnalyze, loading }) {
  const [value, setValue] = useState('')
  const inputRef = useRef(null)

  useEffect(() => { inputRef.current?.focus() }, [])

  const submit = () => {
    const t = value.trim().toUpperCase()
    if (t) onAnalyze(t)
  }

  return (
    <div className="w-full max-w-2xl mx-auto">
      <div className="flex gap-2">
        <input
          ref={inputRef}
          value={value}
          onChange={e => setValue(e.target.value.toUpperCase())}
          onKeyDown={e => e.key === 'Enter' && submit()}
          placeholder="Enter ticker symbol (e.g. SPY, AAPL, BTC-USD)"
          disabled={loading}
          className="flex-1 bg-slate-800 border border-slate-600 rounded-lg px-4 py-3
                     text-white placeholder-slate-500 text-lg font-mono
                     focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500
                     disabled:opacity-50"
        />
        <button
          onClick={submit}
          disabled={loading || !value.trim()}
          className="px-6 py-3 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-700
                     disabled:text-slate-500 text-white font-semibold rounded-lg
                     transition-colors whitespace-nowrap"
        >
          {loading ? 'Analyzing…' : 'Analyze'}
        </button>
      </div>
      <div className="flex gap-2 mt-3 flex-wrap">
        <span className="text-xs text-slate-500">Try:</span>
        {SUGGESTIONS.map(s => (
          <button
            key={s}
            onClick={() => { setValue(s); onAnalyze(s) }}
            disabled={loading}
            className="text-xs text-slate-400 hover:text-blue-400 font-mono
                       bg-slate-800 hover:bg-slate-700 px-2 py-0.5 rounded
                       border border-slate-700 transition-colors disabled:opacity-40"
          >
            {s}
          </button>
        ))}
      </div>
    </div>
  )
}
