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
            ? 'SET ticker — KBANK, PTT, ADVANC…'
            : 'Ticker symbol — SPY, AAPL, BTC-USD…'}
          disabled={loading}
          className="flex-1 min-w-0 bg-slate-900/80 border border-slate-700/80 rounded-xl
                     px-4 py-3.5 text-white placeholder-slate-600 text-base font-mono
                     focus:outline-none focus:border-blue-500/70 focus:ring-1 focus:ring-blue-500/40
                     disabled:opacity-50 transition-colors"
        />
        <button
          onClick={submit}
          disabled={loading || !value.trim()}
          className="shrink-0 min-w-[88px] min-h-[52px] px-5 bg-blue-600 hover:bg-blue-500
                     active:bg-blue-700 disabled:bg-slate-800 disabled:text-slate-600
                     text-white font-semibold rounded-xl transition-colors cursor-pointer"
        >
          {loading ? '…' : 'Analyze'}
        </button>
      </div>

      {/* Market tabs + quick picks — scrollable on mobile */}
      <div className="flex items-center gap-1.5 mt-3 overflow-x-auto pb-1 scrollbar-none">
        {['US', 'TH'].map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`shrink-0 text-xs px-3 py-1.5 rounded-lg font-medium transition-colors border cursor-pointer
              ${tab === t
                ? 'bg-blue-600/20 border-blue-500/60 text-blue-300'
                : 'bg-slate-800/60 border-slate-700/60 text-slate-500 hover:text-slate-300'}`}
          >
            {t === 'TH' ? '🇹🇭 Thai SET' : '🇺🇸 US'}
          </button>
        ))}
        <span className="shrink-0 text-xs text-slate-700 ml-1">Try:</span>
        {picks.map(s => (
          <button
            key={s}
            onClick={() => { setValue(s); onAnalyze(s) }}
            disabled={loading}
            className="shrink-0 text-xs text-slate-500 hover:text-blue-400 font-mono
                       bg-slate-800/50 hover:bg-slate-800 px-2.5 py-1 rounded-lg
                       border border-slate-700/50 transition-colors disabled:opacity-40 cursor-pointer"
          >
            {s}
          </button>
        ))}
      </div>
    </div>
  )
}
