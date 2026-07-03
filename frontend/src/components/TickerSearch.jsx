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
          className="flex-1 min-w-0 rounded-[22px_16px_22px_18px] px-5 py-3.5 text-base font-mono outline-none disabled:opacity-50 transition-all"
          style={{ background: 'rgba(11,25,18,0.85)', border: '1px solid var(--bio-border)', color: 'var(--bio-text)', caretColor: '#3DFFA8' }}
          onFocus={e => { e.target.style.borderColor = 'rgba(61,255,168,0.6)'; e.target.style.boxShadow = '0 0 0 3px rgba(61,255,168,0.1), 0 0 20px rgba(61,255,168,0.08)' }}
          onBlur={e  => { e.target.style.borderColor = 'var(--bio-border)'; e.target.style.boxShadow = 'none' }}
        />
        <button
          onClick={submit}
          disabled={loading || !value.trim()}
          className="shrink-0 min-w-[96px] min-h-[52px] px-5 font-semibold rounded-[18px_24px_18px_22px] transition-all cursor-pointer disabled:opacity-40"
          style={{
            background: loading || !value.trim() ? 'rgba(29,58,43,0.6)' : 'linear-gradient(135deg, #3DFFA8, #45E8E8)',
            color: loading || !value.trim() ? 'var(--bio-dim)' : '#050E0A',
            boxShadow: loading || !value.trim() ? 'none' : '0 0 24px rgba(61,255,168,0.28)',
          }}>
          {loading ? '…' : 'Analyze'}
        </button>
      </div>

      <div className="flex items-center gap-1.5 mt-3 overflow-x-auto pb-1 scrollbar-none">
        {['US', 'TH'].map(t => (
          <button key={t} onClick={() => setTab(t)}
            className="shrink-0 text-xs px-3 py-1.5 rounded-full font-medium transition-colors cursor-pointer"
            style={tab === t
              ? { background: 'rgba(61,255,168,0.12)', border: '1px solid rgba(61,255,168,0.5)', color: 'var(--bio-green)' }
              : { background: 'rgba(29,58,43,0.5)', border: '1px solid var(--bio-border)', color: 'var(--bio-muted)' }}>
            {t === 'TH' ? '🇹🇭 Thai SET' : '🇺🇸 US'}
          </button>
        ))}
        <span className="shrink-0 text-xs ml-1 font-serif italic" style={{ color: 'var(--bio-dim)' }}>Try:</span>
        {picks.map(s => (
          <button key={s} onClick={() => { setValue(s); onAnalyze(s) }} disabled={loading}
            className="shrink-0 text-xs font-mono px-2.5 py-1 rounded-full transition-colors disabled:opacity-40 cursor-pointer"
            style={{ background: 'rgba(29,58,43,0.4)', border: '1px solid var(--bio-border)', color: 'var(--bio-muted)' }}
            onMouseEnter={e => { e.target.style.color = 'var(--bio-cyan)'; e.target.style.borderColor = 'rgba(69,232,232,0.4)' }}
            onMouseLeave={e => { e.target.style.color = 'var(--bio-muted)'; e.target.style.borderColor = 'var(--bio-border)' }}>
            {s}
          </button>
        ))}
      </div>
    </div>
  )
}
