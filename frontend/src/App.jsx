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

// ── Pixel background: tiled grid + blinking arcade stars + CRT scanlines.
//    Scanlines live back here at z -10 so they never dim foreground text. ──
function PixelBackground() {
  const stars = [
    { top: '12%', left: '18%', c: '#73EFF7', d: 0 },   { top: '24%', left: '78%', c: '#FFCD75', d: 0.4 },
    { top: '40%', left: '8%',  c: '#A7F070', d: 0.9 },  { top: '62%', left: '88%', c: '#41A6F6', d: 0.2 },
    { top: '74%', left: '30%', c: '#73EFF7', d: 0.6 },  { top: '18%', left: '52%', c: '#F4F4F4', d: 1.1 },
    { top: '84%', left: '64%', c: '#FFCD75', d: 0.3 },  { top: '52%', left: '44%', c: '#A7F070', d: 0.7 },
  ]
  return (
    <div className="fixed inset-0 overflow-hidden" style={{ zIndex: -10, background: 'var(--px-bg)' }}>
      <div className="absolute inset-0" style={{
        backgroundImage: 'linear-gradient(rgba(86,108,134,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(86,108,134,0.08) 1px, transparent 1px)',
        backgroundSize: '32px 32px',
      }} />
      <div className="absolute inset-0" style={{
        background: 'repeating-linear-gradient(0deg, rgba(0,0,0,0.14) 0px, rgba(0,0,0,0.14) 1px, transparent 1px, transparent 4px)',
      }} />
      {stars.map((s, i) => (
        <span key={i} className="absolute" style={{
          top: s.top, left: s.left, width: 4, height: 4, background: s.c,
          animation: `starBlink ${2 + (i % 3)}s steps(2) ${s.d}s infinite`,
        }} />
      ))}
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
              color: ['#A7F070','#41A6F6','#B13E53','#A7F070','#FFCD75','#73EFF7'][i],
              bottom: '28px', left: `${8 + i * 15}%`,
              animation: 'floatMoney 1.9s steps(6) infinite',
              animationDelay: `${i * 0.32}s`,
            }}>{p}</span>
        ))}
        <div style={{ perspective: '280px' }}>
          <div className="w-20 h-20 flex items-center justify-center text-3xl font-black pixel-box"
               style={{
                 background: '#FFCD75', color: '#1A1C2C',
                 animation: 'coinSpin 1.1s steps(8) infinite',
                 transformStyle: 'preserve-3d',
               }}>$</div>
        </div>
      </div>

      <div className="flex items-end gap-1.5 h-10">
        {[28, 20, 38, 16, 32, 22, 40].map((h, i) => (
          <div key={i} className="w-3 origin-bottom"
               style={{
                 height: `${h}px`,
                 background: i % 2 === 0 ? '#A7F070' : '#B13E53',
                 animation: `candleGrow ${0.55 + i * 0.1}s steps(3) ${i * 0.08}s infinite alternate`,
               }} />
        ))}
      </div>

      <div className="w-full max-w-sm overflow-hidden pixel-box py-1.5" style={{ background: 'var(--px-surface)' }}>
        <div className="flex whitespace-nowrap text-sm font-mono"
             style={{ animation: 'tickerScroll 10s linear infinite', color: 'var(--px-green)' }}>
          <span className="px-2">{TICKER_TAPE}</span>
          <span className="px-2">{TICKER_TAPE}</span>
        </div>
      </div>

      <p key={step} className="font-head text-sm animate-fade cursor-blink"
         style={{ color: 'var(--px-cyan)' }}>
        {LOADING_STEPS[step]}
      </p>
    </div>
  )
}

const NAV_ORDER = { analysis: 0, rankings: 1 }

function IconChart() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square" strokeLinejoin="miter" shapeRendering="crispEdges">
      <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
    </svg>
  )
}
function IconBars() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square" strokeLinejoin="miter" shapeRendering="crispEdges">
      <line x1="18" y1="20" x2="18" y2="10" /><line x1="12" y1="20" x2="12" y2="4" /><line x1="6" y1="20" x2="6" y2="14" />
    </svg>
  )
}
function IconStar() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square" strokeLinejoin="miter" shapeRendering="crispEdges">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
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
  const prevViewRef                       = useRef('analysis')

  useEffect(() => {
    if (!loading) return
    setLoadingStep(0)
    const id = setInterval(() => setLoadingStep(s => (s + 1) % LOADING_STEPS.length), 3500)
    return () => clearInterval(id)
  }, [loading])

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
    ? { color: 'var(--px-bg)', background: 'var(--px-blue)', border: '2px solid var(--px-cyan)' }
    : { color: 'var(--px-muted)', background: 'var(--px-surface)', border: '2px solid var(--px-border)' }

  return (
    <div className="min-h-screen" style={{ color: 'var(--px-text)' }}>
      <PixelBackground />

      {/* ── Header ── */}
      <header className="sticky top-0 z-30"
              style={{ background: 'var(--px-bg)', borderBottom: '2px solid var(--px-border)' }}>
        <div className="max-w-7xl mx-auto px-4 md:px-6">
          <div className="flex items-center justify-between h-16">

            {/* Brand */}
            <div className="flex items-center gap-2.5">
              <span className="inline-block" style={{ width: 12, height: 12, background: 'var(--px-green)', boxShadow: '0 0 0 2px var(--px-bg), 0 0 0 4px var(--px-green)' }} />
              <span className="font-pixel text-xs md:text-sm" style={{ color: 'var(--px-text)' }}>
                TRADE ADVISOR
              </span>
              <span className="font-head text-[11px] px-1.5 py-0.5"
                    style={{ color: 'var(--px-yellow)', border: '2px solid var(--px-yellow)' }}>
                BETA
              </span>
            </div>

            {/* Desktop nav */}
            <nav className="hidden md:flex items-center gap-2">
              {[{ id: 'analysis', label: 'ANALYSIS' }, { id: 'rankings', label: 'RANKINGS' }].map(item => (
                <button key={item.id} onClick={() => switchView(item.id)}
                  className="font-head text-xs px-3 py-2 transition-none cursor-pointer"
                  style={navItemStyle(view === item.id)}>
                  {item.label}
                </button>
              ))}
              <button onClick={() => setShowWatchlist(true)}
                className="font-head text-xs px-3 py-2 transition-none cursor-pointer"
                style={navItemStyle(false)}>
                WATCHLIST
              </button>
            </nav>

            <button onClick={() => setShowWatchlist(true)}
              className="md:hidden flex items-center justify-center w-10 h-10 cursor-pointer"
              style={{ color: 'var(--px-muted)' }}>
              <IconStar />
            </button>
          </div>
        </div>
      </header>

      {/* ── Main ── */}
      <main className="max-w-7xl mx-auto px-3 md:px-6 py-6 md:py-8 pb-bottom-nav md:!pb-8">
        <div key={view} className={slideClass}>

          {view === 'rankings' && <RankingsPage onSelectTicker={handleRankingSelect} />}

          {view === 'analysis' && (
            <>
              <div className="mb-6 md:mb-8">
                <TickerSearch onAnalyze={analyze} loading={loading} />
              </div>

              {loading && <MoneyLoader step={loadingStep} />}

              {error && !loading && (
                <div className="max-w-xl mx-auto text-center p-5 pixel-box"
                     style={{ background: 'var(--px-surface)', borderColor: 'var(--px-red)' }}>
                  <p className="font-pixel text-sm mb-3" style={{ color: 'var(--px-red)' }}>ANALYSIS FAILED</p>
                  <p className="text-sm" style={{ color: 'var(--px-muted)' }}>{error}</p>
                </div>
              )}

              {result && !loading && (
                <div className="space-y-4 md:space-y-5 animate-fade-in">
                  <VerdictCard result={result} onWatchlistChange={() => {}} rankInfo={rankInfo} />
                  <AnalystPanel analyst={result.analyst} currency={result.currency} quoteType={result.quote_type} />
                  <div className="grid grid-cols-1 md:grid-cols-5 gap-4 md:gap-5">
                    <div className="md:col-span-3 space-y-4 md:space-y-5">
                      <PriceChart ticker={result.ticker} currency={result.currency} />
                      <IndicatorPanel votes={result.technical?.votes} />
                    </div>
                    <div className="md:col-span-2 space-y-4 md:space-y-5">
                      <KeyDrivers articles={result.articles} />
                      <NewsReferences articles={result.articles} />
                    </div>
                  </div>
                  <p className="text-center text-xs pb-4" style={{ color: 'var(--px-dim)' }}>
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
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-30 grid grid-cols-3"
           style={{ background: 'var(--px-bg)', borderTop: '2px solid var(--px-border)', paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}>
        {[
          { id: 'analysis', label: 'ANALYSIS', Icon: IconChart },
          { id: 'rankings', label: 'RANKINGS', Icon: IconBars  },
        ].map(({ id, label, Icon }) => (
          <button key={id} onClick={() => switchView(id)}
            className="flex flex-col items-center justify-center gap-1 py-3 min-h-[56px] cursor-pointer"
            style={{ color: view === id ? 'var(--px-blue)' : 'var(--px-dim)' }}>
            <Icon />
            <span className="font-head text-[10px] tracking-wide">{label}</span>
          </button>
        ))}
        <button onClick={() => setShowWatchlist(true)}
          className="flex flex-col items-center justify-center gap-1 py-3 min-h-[56px] cursor-pointer"
          style={{ color: 'var(--px-dim)' }}>
          <IconStar />
          <span className="font-head text-[10px] tracking-wide">WATCH</span>
        </button>
      </nav>

      {showWatchlist && (
        <WatchlistPanel onClose={() => setShowWatchlist(false)}
                        onSelect={(t) => { setShowWatchlist(false); analyze(t) }} />
      )}
    </div>
  )
}
