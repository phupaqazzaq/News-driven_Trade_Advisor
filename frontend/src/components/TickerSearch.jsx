import { useState, useRef, useEffect } from 'react'

const US_PICKS = ['SPY', 'QQQ', 'AAPL', 'TSLA', 'NVDA', 'BTC-USD', 'AMZN', 'MSFT']
const TH_PICKS = ['PTT', 'KBANK', 'ADVANC', 'AOT', 'CPALL', 'SCB', 'GULF', 'DELTA']

export default function TickerSearch({ onAnalyze, loading }) {
  const [value, setValue] = useState('')
  const [tab, setTab]     = useState('US')
  const inputRef          = useRef(null)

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
          placeholder={tab === 'TH' ? 'SET ticker — KBANK, PTT…' : 'Ticker — SPY, AAPL, BTC-USD…'}
          disabled={loading}
          className="flex-1 min-w-0 rounded-xl px-4 py-3.5 text-base font-mono text-white outline-none disabled:opacity-50 transition-all"
          style={{ background: 'rgba(19,0,40,0.8)', border: '1px solid rgba(185,103,255,0.3)', caretColor: '#FF71CE' }}
          onFocus={e => { e.target.style.borderColor = 'rgba(255,113,206,0.7)'; e.target.style.boxShadow = '0 0 0 3px rgba(255,113,206,0.12), 0 0 20px rgba(255,113,206,0.15)' }}
          onBlur={e  => { e.target.style.borderColor = 'rgba(185,103,255,0.3)'; e.target.style.boxShadow = 'none' }}
        />
        <button
          onClick={submit}
          disabled={loading || !value.trim()}
          className="shrink-0 min-w-[100px] min-h-[52px] px-5 rounded-xl font-bold uppercase tracking-wider text-sm text-white transition-all cursor-pointer disabled:opacity-40"
          style={{
            background: loading || !value.trim()
              ? 'rgba(185,103,255,0.2)'
              : 'linear-gradient(135deg, #FF71CE, #B967FF, #01CDFE)',
            boxShadow: loading || !value.trim() ? 'none' : '0 0 22px rgba(255,113,206,0.4)',
          }}>
          {loading ? '…' : 'Analyze'}
        </button>
      </div>

      <div className="flex items-center gap-1.5 mt-3 overflow-x-auto pb-1 scrollbar-none">
        {['US', 'TH'].map(t => (
          <button key={t} onClick={() => setTab(t)}
            className="shrink-0 text-xs px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer"
            style={tab === t
              ? { background: 'rgba(255,113,206,0.12)', border: '1px solid rgba(255,113,206,0.5)', color: '#FF71CE' }
              : { background: 'rgba(185,103,255,0.06)', border: '1px solid rgba(185,103,255,0.2)', color: 'rgba(185,103,255,0.6)' }}>
            {t === 'TH' ? '🇹🇭 Thai SET' : '🇺🇸 US'}
          </button>
        ))}
        <span className="shrink-0 text-xs ml-1" style={{ color: 'rgba(185,103,255,0.35)' }}>Try:</span>
        {picks.map(s => (
          <button key={s} onClick={() => { setValue(s); onAnalyze(s) }} disabled={loading}
            className="shrink-0 text-xs font-mono px-2.5 py-1 rounded-lg transition-all cursor-pointer disabled:opacity-40"
            style={{ background: 'rgba(19,0,40,0.6)', border: '1px solid rgba(185,103,255,0.2)', color: 'rgba(1,205,254,0.7)' }}
            onMouseEnter={e => { e.target.style.color = '#01CDFE'; e.target.style.borderColor = 'rgba(1,205,254,0.45)'; e.target.style.textShadow = '0 0 8px rgba(1,205,254,0.6)' }}
            onMouseLeave={e => { e.target.style.color = 'rgba(1,205,254,0.7)'; e.target.style.borderColor = 'rgba(185,103,255,0.2)'; e.target.style.textShadow = 'none' }}>
            {s}
          </button>
        ))}
      </div>
    </div>
  )
}
