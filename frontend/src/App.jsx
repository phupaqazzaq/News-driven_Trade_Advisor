import { useState, useEffect, useRef } from 'react'
import TickerSearch from './components/TickerSearch'
import VerdictCard from './components/VerdictCard'
import PriceChart from './components/PriceChart'
import IndicatorPanel from './components/IndicatorPanel'
import KeyDrivers from './components/KeyDrivers'
import NewsReferences from './components/NewsReferences'
import WatchlistPanel from './components/WatchlistPanel'
import AnalystPanel from './components/AnalystPanel'
import RankingsPage from './components/RankingsPage'
import MarketNewsFeed from './components/MarketNewsFeed'
import BattleMode from './components/BattleMode'
import * as api from './api'
import './index.css'

const LOADING_STEPS = [
  'Fetching price data…',
  'Running 7 technical indicators…',
  'Collecting news from multiple sources…',
  'Scoring sentiment with FinBERT…',
  'Analysing macro conditions…',
  'Computing composite score…',
]

const TICKER_TAPE = 'AAPL +1.2%  NVDA +3.4%  BTC +2.1%  SPY +0.8%  TSLA -0.6%  AMZN +1.9%  GOOGL +0.5%  META +2.3%  QQQ +1.1%  ETH +4.2%  '
const MONEY_PARTICLES = ['$', '$', '💵', '$', '₿', '$']

const EQ_BARS = Array.from({ length: 32 }, (_, i) => ({
  dur: 0.6 + ((i * 7) % 10) * 0.09,
  delay: ((i * 13) % 8) * 0.11,
  max: 10 + ((i * 11) % 22),
}))

function Palm({ side }) {
  return (
    <svg width="130" height="190" viewBox="0 0 140 200" fill="#08000F"
         className="animate-palm-sway"
         style={{ [side]: '-16px', position: 'absolute', bottom: 0, opacity: 0.9,
                  transform: side === 'right' ? 'scaleX(-1)' : undefined }}>
      <path d="M68 200 Q60 140 72 95 L80 97 Q70 142 78 200 Z" />
      <path d="M75 96 Q40 70 12 78 Q45 88 72 102 Z" />
      <path d="M75 96 Q100 62 132 72 Q100 84 78 102 Z" />
      <path d="M74 95 Q60 55 30 45 Q62 72 72 100 Z" />
      <path d="M76 95 Q88 52 118 42 Q90 70 78 100 Z" />
      <path d="M75 94 Q72 48 52 30 Q80 55 79 98 Z" />
      <path d="M75 94 Q80 46 100 30 Q78 58 73 98 Z" />
      <circle cx="70" cy="99" r="5" /><circle cx="80" cy="101" r="5" />
    </svg>
  )
}

// ── Signature: Miami sunset horizon — banded sun pulsing like an NCS
//    visualizer core (beat rings + EQ bars on the horizon), endless
//    scrolling neon grid, palms swaying at the edges. ──
function MiamiBackground() {
  return (
    <div className="fixed inset-0 overflow-hidden" style={{ zIndex: -10, background: 'var(--vice-bg)' }}>

      {/* Sky: dusk gradient */}
      <div className="absolute inset-x-0 top-0 overflow-hidden" style={{ height: '52%' }}>
        <div className="absolute inset-0"
             style={{ background: 'linear-gradient(180deg, #0D0015 0%, #1B0338 48%, #3D0A50 78%, rgba(255,41,117,0.28) 100%)' }} />

        {/* NCS-style beat rings emanating from the sun */}
        {[0, 1, 2].map(i => (
          <div key={i} className="absolute left-1/2 rounded-full pointer-events-none"
               style={{
                 bottom: -105, width: 210, height: 210, marginLeft: -105,
                 border: '1.5px solid rgba(255,113,206,0.5)',
                 animation: `beatRing 3.6s cubic-bezier(0.2, 0.6, 0.4, 1) ${i * 1.2}s infinite`,
               }} />
        ))}

        {/* Sun glow halo — breathes */}
        <div className="absolute left-1/2 animate-sun-pulse rounded-full pointer-events-none"
             style={{
               bottom: -150, width: 320, height: 320, marginLeft: -160,
               background: 'radial-gradient(circle, rgba(255,41,117,0.4) 0%, rgba(255,158,79,0.15) 45%, transparent 68%)',
               filter: 'blur(28px)',
             }} />

        {/* Banded retro sun */}
        <div className="absolute left-1/2 rounded-full"
             style={{
               bottom: -105, width: 210, height: 210, marginLeft: -105,
               background: 'linear-gradient(180deg, #FFD319 0%, #FF9E4F 38%, #FF2975 72%, #FF71CE 100%)',
               WebkitMaskImage: 'repeating-linear-gradient(0deg, transparent 0px, transparent 5px, #000 5px, #000 17px)',
               maskImage: 'repeating-linear-gradient(0deg, transparent 0px, transparent 5px, #000 5px, #000 17px)',
             }} />
      </div>

      {/* Horizon line — pulsing neon */}
      <div className="absolute inset-x-0"
           style={{
             top: '52%', height: 2, marginTop: -1,
             background: 'linear-gradient(90deg, transparent 0%, rgba(1,205,254,0.6) 25%, rgba(255,113,206,0.85) 50%, rgba(1,205,254,0.6) 75%, transparent 100%)',
             animation: 'horizonPulse 4s ease-in-out infinite',
             boxShadow: '0 0 18px rgba(255,113,206,0.5)',
           }} />

      {/* EQ visualizer bars rising from the horizon */}
      <div className="absolute inset-x-0 flex items-end justify-center gap-[3px] pointer-events-none"
           style={{ bottom: '48%', height: 34, paddingBottom: 2 }}>
        {EQ_BARS.map((b, i) => (
          <span key={i} className="w-1 rounded-t-sm origin-bottom"
                style={{
                  height: b.max,
                  background: i % 2 === 0 ? 'rgba(1,205,254,0.55)' : 'rgba(255,113,206,0.55)',
                  animation: `eqBar ${b.dur}s ease-in-out ${b.delay}s infinite alternate`,
                }} />
        ))}
      </div>

      {/* Scrolling perspective grid floor */}
      <div className="absolute inset-x-0 bottom-0 overflow-hidden" style={{ height: '48%' }}>
        <div className="absolute animate-grid-scroll"
             style={{
               inset: '-60px -20%',
               backgroundImage: `
                 linear-gradient(rgba(255,113,206,0.32) 1.5px, transparent 1.5px),
                 linear-gradient(90deg, rgba(1,205,254,0.2) 1.5px, transparent 1.5px)
               `,
               backgroundSize: '60px 60px',
               transform: 'perspective(500px) rotateX(68deg)',
               transformOrigin: 'top center',
             }} />
        <div className="absolute inset-0"
             style={{ background: 'linear-gradient(180deg, transparent 0%, rgba(13,0,21,0.85) 90%)' }} />
      </div>

      {/* Palms */}
      <Palm side="left" />
      <Palm side="right" />

      {/* VHS scanlines — behind content, never over text */}
      <div className="absolute inset-0 pointer-events-none"
           style={{ background: 'repeating-linear-gradient(0deg, transparent, transparent 3px, rgba(0,0,0,0.07) 3px, rgba(0,0,0,0.07) 4px)' }} />
    </div>
  )
}

function MoneyLoader({ step }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 gap-6 select-none">
      <div className="relative flex items-end justify-center w-36 h-32">
        {MONEY_PARTICLES.map((p, i) => (
          <span key={i} className="absolute font-mono font-bold text-sm pointer-events-none"
            style={{
              color: ['#FF71CE','#01CDFE','#05FFA1','#B967FF','#FF9E4F','#01CDFE'][i],
              bottom: '28px', left: `${8 + i * 15}%`,
              animation: 'floatMoney 1.9s ease-out infinite',
              animationDelay: `${i * 0.32}s`,
            }}>{p}</span>
        ))}
        <div style={{ perspective: '280px' }}>
          <div className="w-20 h-20 rounded-full flex items-center justify-center text-3xl font-black text-white"
               style={{
                 background: 'radial-gradient(circle at 35% 30%, #FFD319, #FF9E4F 40%, #FF2975 75%, #FF71CE)',
                 boxShadow: '0 0 28px rgba(255,113,206,0.6), inset 0 -4px 8px rgba(0,0,0,0.3)',
                 animation: 'coinSpin 1.1s linear infinite',
                 transformStyle: 'preserve-3d',
               }}>$</div>
        </div>
      </div>

      <div className="flex items-end gap-1.5 h-10">
        {[28, 20, 38, 16, 32, 22, 40].map((h, i) => (
          <div key={i} className="w-3 rounded-sm origin-bottom"
               style={{
                 height: `${h}px`,
                 background: i % 2 === 0 ? '#05FFA1' : '#FF71CE',
                 animation: `candleGrow ${0.55 + i * 0.1}s ease-in-out ${i * 0.08}s infinite alternate`,
               }} />
        ))}
      </div>

      <div className="w-full max-w-sm overflow-hidden rounded-lg py-1.5"
           style={{ background: 'rgba(19,0,40,0.7)', border: '1px solid rgba(185,103,255,0.3)' }}>
        <div className="flex whitespace-nowrap text-xs font-mono"
             style={{ animation: 'tickerScroll 10s linear infinite', color: '#01CDFE' }}>
          <span className="px-2">{TICKER_TAPE}</span>
          <span className="px-2">{TICKER_TAPE}</span>
        </div>
      </div>

      <p key={step} className="text-sm font-semibold uppercase tracking-widest animate-fade"
         style={{ color: '#B967FF' }}>
        {LOADING_STEPS[step]}
      </p>
    </div>
  )
}

// Drives the view-switch slide direction at `slideClass`. A view missing from this map
// yields `undefined`, and `undefined > n` is false, so it would always slide from the
// left — every new view needs an entry here.
const NAV_ORDER = { analysis: 0, battle: 1, rankings: 2 }

function IconChart() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
    </svg>
  )
}
function IconBars() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="20" x2="18" y2="10" /><line x1="12" y1="20" x2="12" y2="4" /><line x1="6" y1="20" x2="6" y2="14" />
    </svg>
  )
}
function IconStar() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
  )
}
function IconSwords() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="14.5 17.5 3 6 3 3 6 3 17.5 14.5" />
      <line x1="13" y1="19" x2="19" y2="13" /><line x1="16" y1="16" x2="20" y2="20" />
      <polyline points="9.5 14.5 21 3 21 6 14.5 12.5" />
    </svg>
  )
}

export default function App() {
  const [result, setResult]               = useState(null)
  const [loading, setLoading]             = useState(false)
  const [error, setError]                 = useState(null)
  const [showWatchlist, setShowWatchlist] = useState(false)
  const [loadingStep, setLoadingStep]     = useState(0)
  const [view, setView]                   = useState('analysis')
  const [rankInfo, setRankInfo]           = useState(null)
  const [matchHeight, setMatchHeight]     = useState(null)
  const prevViewRef                       = useRef('analysis')
  const leftColRef                        = useRef(null)

  useEffect(() => {
    if (!loading) return
    setLoadingStep(0)
    const id = setInterval(() => setLoadingStep(s => (s + 1) % LOADING_STEPS.length), 3500)
    return () => clearInterval(id)
  }, [loading])

  useEffect(() => {
    const el = leftColRef.current
    if (!el || !result) { setMatchHeight(null); return }
    const mq = window.matchMedia('(min-width: 768px)')
    const update = () => setMatchHeight(mq.matches ? el.offsetHeight : null)
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    mq.addEventListener('change', update)
    return () => { ro.disconnect(); mq.removeEventListener('change', update) }
  }, [result])

  const switchView = (next) => {
    if (next === view) return
    prevViewRef.current = view
    setView(next)
  }

  const slideClass = NAV_ORDER[view] > NAV_ORDER[prevViewRef.current]
    ? 'animate-view-right' : 'animate-view-left'

  const analyze = async (ticker) => {
    setLoading(true); setError(null); setResult(null); setRankInfo(null)
    prevViewRef.current = view
    setView('analysis')
    try {
      const data = await api.analyze(ticker)
      setResult(data)
      api.getTickerRank(data.ticker, 1).then(rows => {
        if (rows?.length > 0) setRankInfo(rows[0])
      }).catch(() => {})
    } catch (err) {
      setError(err.response?.data?.detail ?? 'Analysis failed. Check the ticker symbol and try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleRankingSelect = (ticker) => { switchView('analysis'); analyze(ticker) }

  const navItemStyle = (active) => active
    ? { color: '#FF71CE', background: 'rgba(255,113,206,0.1)', border: '1px solid rgba(255,113,206,0.45)' }
    : { color: 'rgba(232,213,255,0.55)', border: '1px solid rgba(185,103,255,0.22)' }

  return (
    <div className="min-h-screen" style={{ color: 'var(--vice-text)' }}>
      <MiamiBackground />

      {/* ── Header ── */}
      <header className="sticky top-0 z-30 backdrop-blur-md"
              style={{ background: 'rgba(13,0,21,0.9)', borderBottom: '1px solid rgba(185,103,255,0.22)' }}>
        <div className="max-w-7xl mx-auto px-4 md:px-6">
          <div className="flex items-center justify-between h-14">

            {/* Brand — neon script sign */}
            <div className="flex items-center gap-3">
              <span className="font-script text-2xl leading-none animate-neon-flicker"
                    style={{ color: '#FF71CE', textShadow: '0 0 12px rgba(255,113,206,0.9), 0 0 30px rgba(255,113,206,0.5)' }}>
                Trade Advisor
              </span>
              <span className="text-[10px] font-bold uppercase tracking-[0.2em] px-2 py-0.5 rounded"
                    style={{ color: '#01CDFE', border: '1px solid rgba(1,205,254,0.5)', background: 'rgba(1,205,254,0.08)' }}>
                beta
              </span>
            </div>

            {/* Desktop nav */}
            <nav className="hidden md:flex items-center gap-1.5">
              {[{ id: 'analysis', label: 'Analysis' }, { id: 'battle', label: 'Battle' }, { id: 'rankings', label: 'Rankings' }].map(item => (
                <button key={item.id} onClick={() => switchView(item.id)}
                  className="text-xs font-bold uppercase tracking-widest px-3.5 py-2 rounded-lg transition-colors cursor-pointer"
                  style={navItemStyle(view === item.id)}>
                  {item.label}
                </button>
              ))}
              <button onClick={() => setShowWatchlist(true)}
                className="text-xs font-bold uppercase tracking-widest px-3.5 py-2 rounded-lg transition-colors cursor-pointer"
                style={navItemStyle(false)}>
                Watchlist
              </button>
            </nav>

            <button onClick={() => setShowWatchlist(true)}
              className="md:hidden flex items-center justify-center w-10 h-10 cursor-pointer"
              style={{ color: 'rgba(232,213,255,0.55)' }}>
              <IconStar />
            </button>
          </div>
        </div>
      </header>

      {/* ── Main ── */}
      <main className="max-w-7xl mx-auto px-3 md:px-6 py-5 md:py-8 pb-bottom-nav md:!pb-8">
        <div key={view} className={slideClass}>

          {view === 'rankings' && <RankingsPage onSelectTicker={handleRankingSelect} />}

          {view === 'battle' && <BattleMode />}

          {view === 'analysis' && (
            <>
              <div className="mb-6 md:mb-8">
                <TickerSearch onAnalyze={analyze} loading={loading} />
              </div>

              {loading && <MoneyLoader step={loadingStep} />}

              {error && !loading && (
                <div className="max-w-xl mx-auto text-center p-5 rounded-2xl"
                     style={{ background: 'rgba(255,53,94,0.1)', border: '1px solid rgba(255,53,94,0.35)' }}>
                  <p className="font-bold uppercase tracking-widest text-sm mb-2 glow-red" style={{ color: '#FF355E' }}>
                    Analysis failed
                  </p>
                  <p className="text-sm" style={{ color: 'rgba(255,53,94,0.8)' }}>{error}</p>
                </div>
              )}

              {result && !loading && (
                <div className="space-y-4 md:space-y-5 animate-fade-in">
                  <VerdictCard result={result} onWatchlistChange={() => {}} rankInfo={rankInfo} />
                  <AnalystPanel analyst={result.analyst} currency={result.currency} quoteType={result.quote_type} />
                  <div className="grid grid-cols-1 md:grid-cols-5 gap-4 md:gap-5 items-start">
                    <div ref={leftColRef} className="md:col-span-3 space-y-4 md:space-y-5">
                      <PriceChart ticker={result.ticker} currency={result.currency} />
                      <IndicatorPanel votes={result.technical?.votes} />
                    </div>
                    <div className="md:col-span-2 flex flex-col" style={matchHeight ? { height: matchHeight } : undefined}>
                      <KeyDrivers articles={result.articles} />
                    </div>
                  </div>
                  <NewsReferences articles={result.articles} />
                  <p className="text-center text-xs pb-4" style={{ color: 'rgba(185,103,255,0.35)' }}>
                    For research and educational purposes only. Not financial advice.
                  </p>
                </div>
              )}

              {!result && !loading && !error && <MarketNewsFeed />}
            </>
          )}
        </div>
      </main>

      {/* ── Mobile bottom nav ── */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-30 backdrop-blur-md grid grid-cols-4"
           style={{ background: 'rgba(13,0,21,0.95)', borderTop: '1px solid rgba(185,103,255,0.22)', paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}>
        {[
          { id: 'analysis', label: 'Analysis', Icon: IconChart },
          { id: 'battle',   label: 'Battle',   Icon: IconSwords },
          { id: 'rankings', label: 'Rankings', Icon: IconBars  },
        ].map(({ id, label, Icon }) => (
          <button key={id} onClick={() => switchView(id)}
            className="flex flex-col items-center justify-center gap-1 py-3 min-h-[52px] cursor-pointer transition-colors"
            style={{ color: view === id ? '#FF71CE' : 'rgba(185,103,255,0.45)' }}>
            <Icon />
            <span className="text-[10px] font-semibold uppercase tracking-wider">{label}</span>
          </button>
        ))}
        <button onClick={() => setShowWatchlist(true)}
          className="flex flex-col items-center justify-center gap-1 py-3 min-h-[52px] cursor-pointer transition-colors"
          style={{ color: 'rgba(185,103,255,0.45)' }}>
          <IconStar />
          <span className="text-[10px] font-semibold uppercase tracking-wider">Watchlist</span>
        </button>
      </nav>

      {showWatchlist && (
        <WatchlistPanel onClose={() => setShowWatchlist(false)}
                        onSelect={(t) => { setShowWatchlist(false); analyze(t) }} />
      )}
    </div>
  )
}
