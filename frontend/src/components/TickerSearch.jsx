import { useState, useRef, useEffect } from 'react'

const US_PICKS = ['SPY', 'QQQ', 'AAPL', 'TSLA', 'NVDA', 'BTC-USD', 'AMZN', 'MSFT']
const TH_PICKS = ['PTT', 'KBANK', 'ADVANC', 'AOT', 'CPALL', 'SCB', 'GULF', 'DELTA']

export default function TickerSearch({ onAnalyze, loading }) {
  const [value, setValue] = useState('')
  const [tab, setTab] = useState('US')
  const inputRef = useRef(null)

  useEffect(() => { inputRef.current?.focus() }, [])

  const submit = () => {
    const t = value.trim().toUpperCase()
    if (t) onAnalyze(t)
  }

  const picks = tab === 'TH' ? TH_PICKS : US_PICKS

  return (
    <div className="w-full max-w-2xl mx-auto">
      <div className="flex gap-2">
        <input
          ref={inputRef}
          value={value}
          onChange={e => setValue(e.target.value.toUpperCase())}
          onKeyDown={e => e.key === 'Enter' && submit()}
          placeholder={tab === 'TH'
            ? 'Enter SET ticker (e.g. KBANK, PTT, ADVANC)'
            : 'Enter ticker symbol (e.g. SPY, AAPL, BTC-USD)'}
          disabled={loading}
          className="flex-1 min-w-0 bg-slate-800 border border-slate-600 rounded-lg px-3 sm:px-4 py-3
                     text-white placeholder-slate-500 text-sm sm:text-lg font-mono
                     focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500
                     disabled:opacity-50"
        />
        <button
          onClick={submit}
          disabled={loading || !value.trim()}
          className="shrink-0 px-4 sm:px-6 py-3 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-700
                     disabled:text-slate-500 text-white font-semibold rounded-lg
                     transition-colors whitespace-nowrap text-sm sm:text-base"
        >
          {loading ? '…' : 'Analyze'}
        </button>
      </div>

      {/* Market tabs + quick picks — scrollable on mobile */}
      <div className="flex items-center gap-1 mt-3 overflow-x-auto pb-1 scrollbar-none">
        {['US', 'TH'].map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`shrink-0 text-xs px-2.5 py-1 rounded font-medium transition-colors border
              ${tab === t
                ? 'bg-blue-600/20 border-blue-500 text-blue-300'
                : 'bg-slate-800 border-slate-700 text-slate-500 hover:text-slate-300'}`}
          >
            {t === 'TH' ? '🇹🇭 Thai SET' : '🇺🇸 US'}
          </button>
        ))}
        <span className="shrink-0 text-xs text-slate-600 ml-2">Try:</span>
        {picks.map(s => (
          <button
            key={s}
            onClick={() => { setValue(s); onAnalyze(s) }}
            disabled={loading}
            className="shrink-0 text-xs text-slate-400 hover:text-blue-400 font-mono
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
