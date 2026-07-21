import { useState, useEffect, useRef } from 'react'
import * as api from '../api'
import { verdictStyle } from '../verdictStyles'
import { formatPrice } from '../format'
import MarketBadge from './MarketBadge'

const REVEAL_MS = 900
const STAGGER_MS = 150

function TickerInput({ value, onChange, onEnter, disabled, placeholder }) {
  return (
    <input
      value={value}
      onChange={e => onChange(e.target.value.toUpperCase())}
      onKeyDown={e => e.key === 'Enter' && onEnter()}
      placeholder={placeholder}
      disabled={disabled}
      className="w-full min-w-0 rounded-xl px-4 py-3.5 text-base font-mono text-white text-center outline-none disabled:opacity-50 transition-all"
      style={{ background: 'rgba(19,0,40,0.8)', border: '1px solid rgba(185,103,255,0.3)', caretColor: '#FF71CE' }}
      onFocus={e => { e.target.style.borderColor = 'rgba(255,113,206,0.7)'; e.target.style.boxShadow = '0 0 0 3px rgba(255,113,206,0.12), 0 0 20px rgba(255,113,206,0.15)' }}
      onBlur={e  => { e.target.style.borderColor = 'rgba(185,103,255,0.3)'; e.target.style.boxShadow = 'none' }}
    />
  )
}

function Fighter({ side, revealed, delay, outcome }) {
  if (!side) return null

  if (side.error) {
    return (
      <div className="rounded-2xl p-5 flex flex-col items-center justify-center text-center min-h-[260px]"
           style={{ background: 'rgba(255,53,94,0.08)', border: '1px solid rgba(255,53,94,0.35)' }}>
        <span className="font-mono font-bold text-xl mb-2 text-white">{side.ticker}</span>
        <p className="font-bold uppercase tracking-widest text-xs mb-2 glow-red" style={{ color: '#FF355E' }}>
          Could not analyze
        </p>
        <p className="text-xs" style={{ color: 'rgba(255,53,94,0.8)' }}>{side.error}</p>
      </div>
    )
  }

  const r     = side.result
  const style = verdictStyle(r.verdict)
  const price = formatPrice(r.current_price, r.currency)

  const isWinner = outcome === 'win'

  return (
    <div className={`vice-card rounded-2xl p-5 flex flex-col min-h-[260px] transition-opacity duration-500 ${isWinner ? 'animate-battle-win' : ''}`}
         style={{
           ...style.cardGlow,
           color: style.accent,
           opacity: outcome === 'lose' ? 0.72 : 1,
         }}>

      <div className="flex items-center gap-2 flex-wrap mb-1">
        <span className="font-mono font-bold text-xl md:text-2xl tracking-tight text-white">{r.ticker}</span>
        <MarketBadge market={r.market} />
      </div>
      <div className="flex items-baseline gap-2 mb-4">
        <p className="text-xs leading-snug truncate" style={{ color: 'rgba(232,213,255,0.5)' }}>{r.name}</p>
        {price && <span className="font-mono text-xs ml-auto shrink-0 text-white">{price}</span>}
      </div>

      <div className={`inline-flex self-start items-center gap-2 px-4 py-2 rounded-xl font-extrabold italic uppercase text-lg md:text-xl tracking-wide mb-5 ${style.glowClass}`}
           style={style.badgeStyle}>
        <span className="not-italic text-base">{style.icon}</span>
        <span>{r.verdict}</span>
      </div>

      <div className="mt-auto">
        <div className="flex justify-between items-baseline mb-1.5">
          <span className="text-[10px] font-bold uppercase tracking-[0.22em]" style={{ color: 'rgba(185,103,255,0.55)' }}>
            confidence
          </span>
          <span className="font-mono font-bold text-xl" style={{ color: style.accent }}>
            {r.confidence_pct}%
          </span>
        </div>
        <div className="h-2.5 rounded-full overflow-hidden" style={{ background: 'rgba(185,103,255,0.15)' }}>
          <div className="h-full rounded-full"
               style={{
                 width: revealed ? `${r.confidence_pct}%` : '0%',
                 transition: `width ${REVEAL_MS}ms cubic-bezier(0.16,1,0.3,1)`,
                 transitionDelay: `${delay}ms`,
                 background: `linear-gradient(90deg, ${style.accent}90, ${style.accent})`,
                 boxShadow: `0 0 10px ${style.accent}70`,
               }} />
        </div>
        <p className="text-[10px] font-mono mt-2" style={{ color: 'rgba(185,103,255,0.45)' }}>
          composite {(r.composite_score * 100).toFixed(1)}
        </p>
      </div>
    </div>
  )
}

export default function BattleMode() {
  const [tickerA, setTickerA] = useState('')
  const [tickerB, setTickerB] = useState('')
  const [phase, setPhase]     = useState('setup')   // setup | fighting | done
  const [sides, setSides]     = useState([null, null])
  const [revealed, setRevealed] = useState(false)
  const [settled, setSettled]   = useState(false)
  const timers = useRef([])

  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  const fight = async () => {
    const a = tickerA.trim().toUpperCase()
    const b = tickerB.trim().toUpperCase()
    if (!a || !b) return

    timers.current.forEach(clearTimeout)
    timers.current = []
    setPhase('fighting'); setSides([null, null]); setRevealed(false); setSettled(false)

    // allSettled, not all — one bad ticker must not discard the other side's result.
    const [ra, rb] = await Promise.allSettled([api.analyze(a), api.analyze(b)])
    const toSide = (s, ticker) => s.status === 'fulfilled'
      ? { ticker, result: s.value }
      : { ticker, error: s.reason?.response?.data?.detail ?? 'Analysis failed. Check the ticker symbol.' }

    setSides([toSide(ra, a), toSide(rb, b)])
    setPhase('done')

    timers.current.push(setTimeout(() => setRevealed(true), 60))
    timers.current.push(setTimeout(() => setSettled(true), 60 + REVEAL_MS + STAGGER_MS))
  }

  const reset = () => {
    timers.current.forEach(clearTimeout)
    timers.current = []
    setPhase('setup'); setSides([null, null]); setRevealed(false); setSettled(false)
  }

  const [A, B] = sides
  const scoreA = A?.result?.composite_score
  const scoreB = B?.result?.composite_score

  // Winner needs both sides to have succeeded; tie compared at 2dp.
  let winner = null
  if (scoreA != null && scoreB != null) {
    const a2 = Math.round(scoreA * 100)
    const b2 = Math.round(scoreB * 100)
    winner = a2 === b2 ? 'draw' : a2 > b2 ? 'A' : 'B'
  }

  const outcomeFor = (which) => {
    if (!settled || !winner || winner === 'draw') return null
    return winner === which ? 'win' : 'lose'
  }

  const busy = phase === 'fighting'

  const resultLine = () => {
    if (!settled) return null
    if (winner === 'draw') return { text: 'Draw', color: '#01CDFE' }
    if (winner) {
      const w = winner === 'A' ? A : B
      return { text: `${w.result.ticker} wins`, color: verdictStyle(w.result.verdict).accent }
    }
    return { text: 'No contest — one side failed to analyze', color: 'rgba(185,103,255,0.7)' }
  }
  const line = resultLine()

  return (
    <div className="max-w-4xl mx-auto">
      <div className="text-center mb-6">
        <h2 className="font-script text-4xl md:text-5xl leading-tight mb-1"
            style={{ color: '#FF71CE', textShadow: '0 0 16px rgba(255,113,206,0.8), 0 0 40px rgba(255,113,206,0.35)' }}>
          Battle Mode
        </h2>
        <p className="text-sm" style={{ color: 'rgba(185,103,255,0.7)' }}>
          Two tickers enter. Higher composite score wins.
        </p>
      </div>

      <div className="vice-card rounded-2xl p-4 md:p-5 mb-6">
        <div className="flex items-center gap-3">
          <div className="flex-1 min-w-0">
            <TickerInput value={tickerA} onChange={setTickerA} onEnter={fight}
                         disabled={busy} placeholder="AAPL" />
          </div>
          <span className="shrink-0 font-script text-2xl md:text-3xl px-1"
                style={{ color: '#01CDFE', textShadow: '0 0 14px rgba(1,205,254,0.7)' }}>
            vs
          </span>
          <div className="flex-1 min-w-0">
            <TickerInput value={tickerB} onChange={setTickerB} onEnter={fight}
                         disabled={busy} placeholder="TSLA" />
          </div>
        </div>

        <div className="flex items-center gap-2 mt-3">
          <button onClick={fight} disabled={busy || !tickerA.trim() || !tickerB.trim()}
            className="flex-1 min-h-[52px] px-5 rounded-xl font-bold uppercase tracking-wider text-sm text-white transition-all cursor-pointer disabled:opacity-40"
            style={{
              background: busy || !tickerA.trim() || !tickerB.trim()
                ? 'rgba(185,103,255,0.2)'
                : 'linear-gradient(135deg, #FF71CE, #B967FF, #01CDFE)',
              boxShadow: busy || !tickerA.trim() || !tickerB.trim() ? 'none' : '0 0 22px rgba(255,113,206,0.4)',
            }}>
            {busy ? 'Fighting…' : 'Fight'}
          </button>
          {phase === 'done' && (
            <button onClick={reset}
              className="shrink-0 min-h-[52px] px-4 rounded-xl text-xs font-bold uppercase tracking-widest cursor-pointer transition-colors"
              style={{ color: 'rgba(232,213,255,0.55)', border: '1px solid rgba(185,103,255,0.22)' }}>
              Reset
            </button>
          )}
        </div>
      </div>

      {busy && (
        <div className="grid grid-cols-2 gap-3 md:gap-5">
          {[0, 1].map(i => (
            <div key={i} className="vice-card rounded-2xl p-5 min-h-[260px] flex flex-col items-center justify-center gap-3">
              <div className="w-10 h-10 rounded-full animate-pulse"
                   style={{ background: 'rgba(255,113,206,0.25)', animationDelay: `${i * 200}ms` }} />
              <span className="text-xs font-mono" style={{ color: 'rgba(185,103,255,0.5)' }}>
                {i === 0 ? tickerA : tickerB}
              </span>
            </div>
          ))}
        </div>
      )}

      {phase === 'done' && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:gap-5">
            <Fighter side={A} revealed={revealed} delay={0}          outcome={outcomeFor('A')} />
            <Fighter side={B} revealed={revealed} delay={STAGGER_MS} outcome={outcomeFor('B')} />
          </div>

          {line && (
            <p className="text-center font-extrabold italic uppercase tracking-widest text-2xl md:text-3xl mt-6 animate-fade"
               style={{ color: line.color, textShadow: `0 0 20px ${line.color}` }}>
              {line.text}
            </p>
          )}

          <p className="text-center text-xs mt-4 pb-4" style={{ color: 'rgba(185,103,255,0.35)' }}>
            For research and educational purposes only. Not financial advice.
          </p>
        </>
      )}

      {phase === 'setup' && (
        <p className="text-center text-sm py-10" style={{ color: 'rgba(185,103,255,0.4)' }}>
          Enter two tickers above — US or Thai SET — and hit Fight.
        </p>
      )}
    </div>
  )
}
