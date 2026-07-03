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

const PLANKTON = [
  { left: '6%',  size: 3, o: 0.5,  dur: 30, delay: 0,   color: 'rgba(61,255,168,0.8)' },
  { left: '15%', size: 2, o: 0.35, dur: 24, delay: 6,   color: 'rgba(69,232,232,0.7)' },
  { left: '26%', size: 4, o: 0.4,  dur: 38, delay: 12,  color: 'rgba(61,255,168,0.6)' },
  { left: '38%', size: 2, o: 0.3,  dur: 27, delay: 3,   color: 'rgba(255,143,166,0.55)' },
  { left: '49%', size: 3, o: 0.45, dur: 33, delay: 17,  color: 'rgba(61,255,168,0.7)' },
  { left: '61%', size: 2, o: 0.3,  dur: 22, delay: 9,   color: 'rgba(69,232,232,0.6)' },
  { left: '72%', size: 4, o: 0.4,  dur: 40, delay: 1,   color: 'rgba(61,255,168,0.55)' },
  { left: '83%', size: 2, o: 0.35, dur: 26, delay: 14,  color: 'rgba(69,232,232,0.7)' },
  { left: '92%', size: 3, o: 0.45, dur: 31, delay: 7,   color: 'rgba(61,255,168,0.75)' },
]

// ── Ambient deep-water field: dim drifting cells + rising plankton motes.
//    Deliberately quiet — the only organism that visibly breathes is the verdict. ──
function BiomimeticBackground() {
  const blobs = [
    { color: 'rgba(61,255,168,0.09)', size: 480, top: '-10%', left: '-8%', dur: 34, mdur: 24 },
    { color: 'rgba(69,232,232,0.07)', size: 400, top: '44%',  left: '72%', dur: 40, mdur: 28 },
    { color: 'rgba(255,143,166,0.05)', size: 320, top: '74%', left: '6%',  dur: 37, mdur: 26 },
  ]
  return (
    <div className="fixed inset-0 overflow-hidden" style={{ zIndex: -10, background: 'var(--bio-bg)' }}>
      <div className="absolute inset-0"
           style={{ background: 'radial-gradient(ellipse at 50% -10%, rgba(61,255,168,0.045) 0%, transparent 55%)' }} />
      {blobs.map((b, i) => (
        <div key={i} className="absolute bio-blob"
             style={{
               top: b.top, left: b.left, width: b.size, height: b.size,
               background: b.color,
               filter: 'blur(70px)',
               animation: `blobMorph ${b.mdur}s var(--morph-ease) infinite, drift ${b.dur}s ease-in-out infinite`,
             }} />
      ))}
      {PLANKTON.map((m, i) => (
        <span key={i} className="plankton"
              style={{
                left: m.left, width: m.size, height: m.size,
                background: m.color, boxShadow: `0 0 ${m.size * 2}px ${m.color}`,
                '--mote-o': m.o, '--mote-dur': `${m.dur}s`, '--mote-delay': `${m.delay}s`,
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
              color: ['#3DFFA8','#45E8E8','#FF8FA6','#3DFFA8','#45E8E8','#3DFFA8'][i],
              bottom: '28px', left: `${8 + i * 15}%`,
              animation: 'floatMoney 1.9s ease-out infinite',
              animationDelay: `${i * 0.32}s`,
            }}>{p}</span>
        ))}
        <div style={{ perspective: '280px' }}>
          <div className="w-20 h-20 flex items-center justify-center text-3xl font-black text-[#050E0A]"
               style={{
                 background: 'radial-gradient(circle at 35% 30%, #7BFFC6, #3DFFA8 55%, #1FB87A)',
                 boxShadow: '0 0 32px rgba(61,255,168,0.5), inset 0 -4px 8px rgba(0,0,0,0.2)',
                 borderRadius: '42% 58% 63% 37% / 41% 44% 56% 59%',
                 animation: 'coinSpin 1.1s linear infinite, blobMorph 6s var(--morph-ease) infinite',
                 transformStyle: 'preserve-3d',
               }}>$</div>
        </div>
      </div>

      <div className="flex items-end gap-1.5 h-10">
        {[28, 20, 38, 16, 32, 22, 40].map((h, i) => (
          <div key={i} className="w-3 rounded-full origin-bottom"
               style={{
                 height: `${h}px`,
                 background: i % 2 === 0 ? '#3DFFA8' : '#FF8FA6',
                 animation: `candleGrow ${0.55 + i * 0.1}s ease-in-out ${i * 0.08}s infinite alternate`,
               }} />
        ))}
      </div>

      <div className="w-full max-w-sm overflow-hidden rounded-2xl py-1.5"
           style={{ background: 'rgba(11,25,18,0.7)', border: '1px solid var(--bio-border)' }}>
        <div className="flex whitespace-nowrap text-xs font-mono"
             style={{ animation: 'tickerScroll 10s linear infinite', color: 'var(--bio-green)' }}>
          <span className="px-2">{TICKER_TAPE}</span>
          <span className="px-2">{TICKER_TAPE}</span>
        </div>
      </div>

      <p key={step} className="text-sm font-medium animate-fade" style={{ color: 'var(--bio-muted)' }}>
        {LOADING_STEPS[step]}
      </p>
    </div>
  )
}

const NAV_ORDER = { analysis: 0, rankings: 1 }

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
    ? { color: 'var(--bio-green)', background: 'rgba(61,255,168,0.1)', border: '1px solid rgba(61,255,168,0.4)' }
    : { color: 'var(--bio-muted)', border: '1px solid var(--bio-border)' }

  return (
    <div className="min-h-screen" style={{ color: 'var(--bio-text)' }}>
      <BiomimeticBackground />

      {/* ── Header ── */}
      <header className="sticky top-0 z-30 backdrop-blur-md"
              style={{ background: 'rgba(5,14,10,0.88)', borderBottom: '1px solid var(--bio-border)' }}>
        <div className="max-w-7xl mx-auto px-4 md:px-6">
          <div className="flex items-center justify-between h-14">

            {/* Brand */}
            <div className="flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full animate-breathe"
                    style={{ background: 'var(--bio-green)' }} />
              <span className="font-serif text-lg font-semibold tracking-tight" style={{ color: 'var(--bio-text)' }}>
                Trade Advisor
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full"
                    style={{ color: 'var(--bio-green)', border: '1px solid rgba(61,255,168,0.4)', background: 'rgba(61,255,168,0.08)' }}>
                beta
              </span>
            </div>

            {/* Desktop nav */}
            <nav className="hidden md:flex items-center gap-1.5">
              {[{ id: 'analysis', label: 'Analysis' }, { id: 'rankings', label: 'Rankings' }].map(item => (
                <button key={item.id} onClick={() => switchView(item.id)}
                  className="text-sm px-4 py-2 rounded-full transition-colors cursor-pointer font-medium"
                  style={navItemStyle(view === item.id)}>
                  {item.label}
                </button>
              ))}
              <button onClick={() => setShowWatchlist(true)}
                className="text-sm px-4 py-2 rounded-full transition-colors cursor-pointer font-medium"
                style={navItemStyle(false)}>
                Watchlist
              </button>
            </nav>

            <button onClick={() => setShowWatchlist(true)}
              className="md:hidden flex items-center justify-center w-10 h-10 cursor-pointer"
              style={{ color: 'var(--bio-muted)' }}>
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
                <div className="max-w-xl mx-auto text-center p-5 rounded-[30px_22px_30px_24px]"
                     style={{ background: 'rgba(255,143,166,0.08)', border: '1px solid rgba(255,143,166,0.3)', color: 'var(--bio-pink)' }}>
                  <p className="font-serif text-lg mb-1">Analysis failed</p>
                  <p className="text-sm" style={{ color: 'rgba(255,143,166,0.75)' }}>{error}</p>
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
                  <p className="text-center text-xs pb-4" style={{ color: 'var(--bio-dim)' }}>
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
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-30 backdrop-blur-md grid grid-cols-3"
           style={{ background: 'rgba(5,14,10,0.95)', borderTop: '1px solid var(--bio-border)', paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}>
        {[
          { id: 'analysis', label: 'Analysis', Icon: IconChart },
          { id: 'rankings', label: 'Rankings', Icon: IconBars  },
        ].map(({ id, label, Icon }) => (
          <button key={id} onClick={() => switchView(id)}
            className="flex flex-col items-center justify-center gap-1 py-3 min-h-[52px] cursor-pointer transition-colors"
            style={{ color: view === id ? 'var(--bio-green)' : 'var(--bio-dim)' }}>
            <Icon />
            <span className="text-[10px] font-medium tracking-wide">{label}</span>
          </button>
        ))}
        <button onClick={() => setShowWatchlist(true)}
          className="flex flex-col items-center justify-center gap-1 py-3 min-h-[52px] cursor-pointer transition-colors"
          style={{ color: 'var(--bio-dim)' }}>
          <IconStar />
          <span className="text-[10px] font-medium tracking-wide">Watchlist</span>
        </button>
      </nav>

      {showWatchlist && (
        <WatchlistPanel onClose={() => setShowWatchlist(false)}
                        onSelect={(t) => { setShowWatchlist(false); analyze(t) }} />
      )}
    </div>
  )
}
