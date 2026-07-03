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
          placeholder={tab === 'TH' ? '> SET TICKER…' : '> TICKER SYMBOL…'}
          disabled={loading}
          className="flex-1 min-w-0 pixel-inset px-4 py-3.5 text-base font-mono font-medium outline-none disabled:opacity-50"
          style={{ background: 'var(--px-bg)', color: 'var(--px-green)', caretColor: 'var(--px-green)' }}
          onFocus={e => e.target.style.borderColor = 'var(--px-green)'}
          onBlur={e  => e.target.style.borderColor = 'var(--px-border)'}
        />
        <button
          onClick={submit}
          disabled={loading || !value.trim()}
          className="shrink-0 min-w-[96px] min-h-[52px] px-5 font-head text-sm transition-none cursor-pointer disabled:opacity-40 pixel-box"
          style={{
            background: loading || !value.trim() ? 'var(--px-surface)' : 'var(--px-blue)',
            color: loading || !value.trim() ? 'var(--px-dim)' : 'var(--px-bg)',
            borderColor: loading || !value.trim() ? 'var(--px-border)' : 'var(--px-cyan)',
          }}>
          {loading ? '...' : 'ANALYZE'}
        </button>
      </div>

      <div className="flex items-center gap-1.5 mt-3 overflow-x-auto pb-1 scrollbar-none">
        {['US', 'TH'].map(t => (
          <button key={t} onClick={() => setTab(t)}
            className="shrink-0 font-head text-[11px] px-3 py-1.5 transition-none cursor-pointer"
            style={tab === t
              ? { background: 'var(--px-blue)', color: 'var(--px-bg)', border: '2px solid var(--px-cyan)' }
              : { background: 'var(--px-surface)', color: 'var(--px-muted)', border: '2px solid var(--px-border)' }}>
            {t === 'TH' ? '🇹🇭 SET' : '🇺🇸 US'}
          </button>
        ))}
        <span className="shrink-0 font-head text-[11px] ml-1" style={{ color: 'var(--px-dim)' }}>TRY:</span>
        {picks.map(s => (
          <button key={s} onClick={() => { setValue(s); onAnalyze(s) }} disabled={loading}
            className="shrink-0 text-sm font-mono px-2.5 py-1 transition-none disabled:opacity-40 cursor-pointer"
            style={{ background: 'var(--px-surface)', border: '2px solid var(--px-border)', color: 'var(--px-muted)' }}
            onMouseEnter={e => { e.target.style.color = 'var(--px-cyan)'; e.target.style.borderColor = 'var(--px-cyan)' }}
            onMouseLeave={e => { e.target.style.color = 'var(--px-muted)'; e.target.style.borderColor = 'var(--px-border)' }}>
            {s}
          </button>
        ))}
      </div>
    </div>
  )
}
