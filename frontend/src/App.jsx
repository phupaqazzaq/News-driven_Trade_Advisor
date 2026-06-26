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

// ── Vaporwave background: perspective grid + atmospheric glow ──
function VaporwaveBackground() {
  return (
    <div className="fixed inset-0 overflow-hidden" style={{ zIndex: -10, background: 'var(--vapor-bg)' }}>
      {/* Top atmospheric purple glow */}
      <div className="absolute inset-x-0 top-0"
           style={{ height: '45%', background: 'linear-gradient(180deg, rgba(185,103,255,0.10) 0%, transparent 100%)' }} />

      {/* Ambient pink orb */}
      <div className="absolute left-1/2 -translate-x-1/2"
           style={{
             top: '18%', width: 360, height: 360,
             borderRadius: '50%',
             background: 'radial-gradient(circle, rgba(255,113,206,0.07) 0%, rgba(185,103,255,0.04) 55%, transparent 70%)',
             filter: 'blur(48px)',
           }} />

      {/* Horizon glow line */}
      <div className="absolute inset-x-0"
           style={{
             bottom: '48%', height: 2,
             background: 'linear-gradient(90deg, transparent 0%, rgba(1,205,254,0.5) 30%, rgba(255,113,206,0.6) 50%, rgba(1,205,254,0.5) 70%, transparent 100%)',
             animation: 'horizonPulse 4s ease-in-out infinite',
           }} />

      {/* Perspective grid floor */}
      <div className="absolute inset-x-0 bottom-0"
           style={{
             height: '50%',
             backgroundImage: `
               linear-gradient(rgba(185,103,255,0.3) 1px, transparent 1px),
               linear-gradient(90deg, rgba(1,205,254,0.18) 1px, transparent 1px)
             `,
             backgroundSize: '60px 60px',
             transform: 'perspective(600px) rotateX(72deg)',
             transformOrigin: 'bottom center',
             opacity: 0.4,
           }} />
    </div>
  )
}

function MoneyLoader({ step }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 gap-6 select-none">
      <div className="relative flex items-end justify-center w-36 h-32">
        {MONEY_PARTICLES.map((p, i) => (
          <span key={i}
            className="absolute font-mono font-bold text-sm pointer-events-none"
            style={{
              color: ['#FF71CE','#01CDFE','#05FFA1','#B967FF','#FF71CE','#01CDFE'][i],
              bottom: '28px', left: `${8 + i * 15}%`,
              animation: `floatMoney 1.9s ease-out infinite`,
              animationDelay: `${i * 0.32}s`,
            }}>{p}</span>
        ))}
        <div style={{ perspective: '280px' }}>
          <div className="w-20 h-20 rounded-full flex items-center justify-center text-3xl font-black"
               style={{
                 background: 'radial-gradient(circle at 35% 30%, #FF71CE, #B967FF 55%, #01CDFE)',
                 boxShadow: '0 0 28px rgba(255,113,206,0.6), 0 4px 12px rgba(0,0,0,0.5), inset 0 -4px 8px rgba(0,0,0,0.3)',
                 animation: 'coinSpin 1.1s linear infinite',
                 transformStyle: 'preserve-3d',
                 color: '#fff',
               }}>$</div>
        </div>
      </div>

      <div className="flex items-end gap-1.5 h-10">
        {[28,20,38,16,32,22,40].map((h, i) => (
          <div key={i} className="w-3 rounded-sm origin-bottom"
               style={{
                 height: `${h}px`,
                 background: i % 2 === 0 ? '#05FFA1' : '#FF71CE',
                 animation: `candleGrow ${0.55+i*0.1}s ease-in-out ${i*0.08}s infinite alternate`,
               }} />
        ))}
      </div>

      <div className="w-full max-w-sm overflow-hidden rounded-lg py-1.5"
           style={{ background: 'rgba(19,0,40,0.7)', border: '1px solid rgba(185,103,255,0.3)' }}>
        <div className="flex gap-0 whitespace-nowrap text-xs font-mono"
             style={{ animation: 'tickerScroll 10s linear infinite', color: '#01CDFE' }}>
          <span className="px-2">{TICKER_TAPE}</span>
          <span className="px-2">{TICKER_TAPE}</span>
        </div>
      </div>

      <p key={step} className="text-sm font-medium animate-fade" style={{ color: '#B967FF' }}>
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
  const [result, setResult]           = useState(null)
  const [loading, setLoading]         = useState(false)
  const [error, setError]             = useState(null)
  const [showWatchlist, setShowWatchlist] = useState(false)
  const [loadingStep, setLoadingStep] = useState(0)
  const [view, setView]               = useState('analysis')
  const [rankInfo, setRankInfo]       = useState(null)
  const prevViewRef                   = useRef('analysis')

  useEffect(() => {
    if (!loading) return
    setLoadingStep(0)
    const id = setInterval(() => setLoadingStep(s => (s+1) % LOADING_STEPS.length), 3500)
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

  const navBtnClass = (id) => {
    const active = (id !== 'watchlist' && view === id)
    return `flex flex-col items-center justify-center gap-1 py-3 min-h-[52px]
            transition-colors cursor-pointer
            ${active ? '' : 'opacity-40 active:opacity-70'}`
  }

  return (
    <div className="min-h-screen" style={{ color: 'var(--vapor-text)' }}>
      <VaporwaveBackground />

      {/* ── Header ── */}
      <header className="sticky top-0 z-30 backdrop-blur-md"
              style={{ background: 'rgba(13,0,21,0.92)', borderBottom: '1px solid rgba(185,103,255,0.2)' }}>
        <div className="max-w-7xl mx-auto px-4 md:px-6">
          <div className="flex items-center justify-between h-14">

            {/* Brand */}
            <div className="flex items-center gap-2.5">
              <span className="font-pixel text-[10px] leading-tight tracking-tight"
                    style={{ background: 'linear-gradient(90deg, #FF71CE, #B967FF, #01CDFE)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
                TRADE<br className="hidden" /> ADVISOR
              </span>
              <span className="font-pixel text-[7px] px-1.5 py-0.5 rounded"
                    style={{ color: '#B967FF', border: '1px solid rgba(185,103,255,0.5)', background: 'rgba(185,103,255,0.1)' }}>
                BETA
              </span>
            </div>

            {/* Desktop nav */}
            <nav className="hidden md:flex items-center gap-1.5">
              {[
                { id: 'analysis',  label: 'Analysis' },
                { id: 'rankings',  label: 'Rankings' },
              ].map(item => (
                <button key={item.id} onClick={() => switchView(item.id)}
                  className="text-sm px-3 py-2 rounded-lg transition-colors cursor-pointer font-medium"
                  style={view === item.id
                    ? { color: '#FF71CE', background: 'rgba(255,113,206,0.1)', border: '1px solid rgba(255,113,206,0.4)' }
                    : { color: 'rgba(232,213,255,0.5)', border: '1px solid rgba(185,103,255,0.2)' }}>
                  {item.label}
                </button>
              ))}
              <button onClick={() => setShowWatchlist(true)}
                className="text-sm px-3 py-2 rounded-lg transition-colors cursor-pointer"
                style={{ color: 'rgba(232,213,255,0.5)', border: '1px solid rgba(185,103,255,0.2)' }}>
                Watchlist
              </button>
            </nav>

            {/* Mobile watchlist */}
            <button onClick={() => setShowWatchlist(true)}
              className="md:hidden flex items-center justify-center w-10 h-10 transition-colors cursor-pointer"
              style={{ color: 'rgba(232,213,255,0.5)' }}>
              <IconStar />
            </button>
          </div>
        </div>
      </header>

      {/* ── Main ── */}
      <main className="max-w-7xl mx-auto px-3 md:px-6 py-5 md:py-8 pb-bottom-nav md:!pb-8">
        <div key={view} className={slideClass}>

          {view === 'rankings' && <RankingsPage onSelectTicker={handleRankingSelect} />}

          {view === 'analysis' && (
            <>
              <div className="mb-6 md:mb-8">
                <TickerSearch onAnalyze={analyze} loading={loading} />
              </div>

              {loading && <MoneyLoader step={loadingStep} />}

              {error && !loading && (
                <div className="max-w-xl mx-auto text-center p-5 rounded-2xl"
                     style={{ background: 'rgba(255,53,94,0.1)', border: '1px solid rgba(255,53,94,0.3)', color: '#FF355E' }}>
                  <p className="font-pixel text-xs mb-2">ANALYSIS FAILED</p>
                  <p className="text-sm" style={{ color: 'rgba(255,53,94,0.8)' }}>{error}</p>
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
                  <p className="text-center text-xs pb-4" style={{ color: 'rgba(185,103,255,0.3)' }}>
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
           style={{ background: 'rgba(13,0,21,0.95)', borderTop: '1px solid rgba(185,103,255,0.2)', paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}>
        <button onClick={() => switchView('analysis')} className={navBtnClass('analysis')}
                style={{ color: view === 'analysis' ? '#FF71CE' : undefined }}>
          <IconChart /><span className="text-[10px] font-medium tracking-wide">Analysis</span>
        </button>
        <button onClick={() => switchView('rankings')} className={navBtnClass('rankings')}
                style={{ color: view === 'rankings' ? '#FF71CE' : undefined }}>
          <IconBars /><span className="text-[10px] font-medium tracking-wide">Rankings</span>
        </button>
        <button onClick={() => setShowWatchlist(true)} className={navBtnClass('watchlist')}>
          <IconStar /><span className="text-[10px] font-medium tracking-wide">Watchlist</span>
        </button>
      </nav>

      {showWatchlist && (
        <WatchlistPanel onClose={() => setShowWatchlist(false)}
                        onSelect={(t) => { setShowWatchlist(false); analyze(t) }} />
      )}
    </div>
  )
}
