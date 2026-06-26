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
import ImageBackground from './components/ImageBackground'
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

function MoneyLoader({ step }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 gap-6 select-none">
      <div className="relative flex items-end justify-center w-36 h-32">
        {MONEY_PARTICLES.map((p, i) => (
          <span
            key={i}
            className="absolute text-green-400 font-mono font-bold text-sm pointer-events-none"
            style={{
              bottom: '28px',
              left: `${8 + i * 15}%`,
              animation: `floatMoney 1.9s ease-out infinite`,
              animationDelay: `${i * 0.32}s`,
            }}
          >
            {p}
          </span>
        ))}
        <div style={{ perspective: '280px' }}>
          <div
            className="w-20 h-20 rounded-full flex items-center justify-center text-3xl font-black text-yellow-900"
            style={{
              background: 'radial-gradient(circle at 35% 30%, #FFE066, #FFB300 55%, #CC8800)',
              boxShadow: '0 0 28px rgba(255,179,0,0.55), 0 4px 12px rgba(0,0,0,0.4), inset 0 -4px 8px rgba(0,0,0,0.2)',
              animation: 'coinSpin 1.1s linear infinite',
              transformStyle: 'preserve-3d',
            }}
          >
            $
          </div>
        </div>
      </div>

      <div className="flex items-end gap-1.5 h-10">
        {[28, 20, 38, 16, 32, 22, 40].map((h, i) => (
          <div
            key={i}
            className="w-3 rounded-sm origin-bottom"
            style={{
              height: `${h}px`,
              background: i % 2 === 0 ? '#22c55e' : '#ef4444',
              animation: `candleGrow ${0.55 + i * 0.1}s ease-in-out ${i * 0.08}s infinite alternate`,
            }}
          />
        ))}
      </div>

      <div className="w-full max-w-sm overflow-hidden rounded-lg bg-slate-900/70 border border-slate-700/50 py-1.5">
        <div
          className="flex gap-0 whitespace-nowrap text-xs font-mono text-emerald-400"
          style={{ animation: 'tickerScroll 10s linear infinite' }}
        >
          <span className="px-2">{TICKER_TAPE}</span>
          <span className="px-2">{TICKER_TAPE}</span>
        </div>
      </div>

      <div className="text-center">
        <p key={step} className="text-slate-200 text-sm font-medium animate-fade">
          {LOADING_STEPS[step]}
        </p>
      </div>
    </div>
  )
}

// NAV_ORDER decides slide direction: higher index = comes from right
const NAV_ORDER = { analysis: 0, rankings: 1 }

// Bottom nav SVG icons — inline, no library needed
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
      <line x1="18" y1="20" x2="18" y2="10" />
      <line x1="12" y1="20" x2="12" y2="4" />
      <line x1="6"  y1="20" x2="6"  y2="14" />
    </svg>
  )
}
function IconStar({ filled }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
  )
}

export default function App() {
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [showWatchlist, setShowWatchlist] = useState(false)
  const [loadingStep, setLoadingStep] = useState(0)
  const [view, setView] = useState('analysis')
  const [rankInfo, setRankInfo] = useState(null)
  const prevViewRef = useRef('analysis')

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
    ? 'animate-view-right'
    : 'animate-view-left'

  const analyze = async (ticker) => {
    setLoading(true)
    setError(null)
    setResult(null)
    setRankInfo(null)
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

  const handleRankingSelect = (ticker) => {
    switchView('analysis')
    analyze(ticker)
  }

  return (
    <div className="min-h-screen text-white">
      <ImageBackground />

      {/* ── Header ── */}
      <header className="sticky top-0 z-30 bg-slate-900/95 backdrop-blur border-b border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 md:px-6">
          <div className="flex items-center justify-between h-14">

            {/* Brand */}
            <div className="flex items-center gap-2.5">
              <span className="text-lg font-bold tracking-tight">📈 Trade Advisor</span>
              <span className="text-xs text-slate-500 bg-slate-800 px-2 py-0.5 rounded font-mono">BETA</span>
            </div>

            {/* Desktop + tablet nav (md and up) */}
            <nav className="hidden md:flex items-center gap-1.5">
              <button
                onClick={() => switchView('analysis')}
                className={`text-sm px-3 py-2 rounded-lg border transition-colors cursor-pointer
                  ${view === 'analysis'
                    ? 'bg-blue-600/20 border-blue-500/60 text-blue-300'
                    : 'border-slate-700 text-slate-400 hover:border-slate-600 hover:text-white'}`}
              >
                Analysis
              </button>
              <button
                onClick={() => switchView('rankings')}
                className={`text-sm px-3 py-2 rounded-lg border transition-colors cursor-pointer
                  ${view === 'rankings'
                    ? 'bg-blue-600/20 border-blue-500/60 text-blue-300'
                    : 'border-slate-700 text-slate-400 hover:border-slate-600 hover:text-white'}`}
              >
                Rankings
              </button>
              <button
                onClick={() => setShowWatchlist(true)}
                className="text-sm text-slate-400 hover:text-white flex items-center gap-1.5
                           px-3 py-2 rounded-lg border border-slate-700 hover:border-slate-600
                           transition-colors cursor-pointer"
              >
                Watchlist
              </button>
            </nav>

            {/* Mobile watchlist button (md and below) */}
            <button
              onClick={() => setShowWatchlist(true)}
              className="md:hidden flex items-center justify-center w-10 h-10 text-slate-400
                         hover:text-white active:text-white transition-colors cursor-pointer"
              aria-label="Open watchlist"
            >
              <IconStar />
            </button>
          </div>
        </div>
      </header>

      {/* ── Main content ── */}
      <main className="max-w-7xl mx-auto px-3 md:px-6 py-5 md:py-8 pb-bottom-nav md:!pb-8">

        {/* View container — key prop triggers slide animation */}
        <div key={view} className={slideClass}>

          {/* Rankings view */}
          {view === 'rankings' && (
            <RankingsPage onSelectTicker={handleRankingSelect} />
          )}

          {/* Analysis view */}
          {view === 'analysis' && (
            <>
              <div className="mb-6 md:mb-8">
                <TickerSearch onAnalyze={analyze} loading={loading} />
              </div>

              {loading && <MoneyLoader step={loadingStep} />}

              {error && !loading && (
                <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-5 text-red-400 max-w-xl mx-auto text-center">
                  <p className="text-lg mb-1">Analysis failed</p>
                  <p className="text-sm text-red-300/80">{error}</p>
                </div>
              )}

              {result && !loading && (
                <div className="space-y-4 md:space-y-5 animate-fade-in">
                  <VerdictCard
                    result={result}
                    onWatchlistChange={() => {}}
                    rankInfo={rankInfo}
                  />
                  <AnalystPanel
                    analyst={result.analyst}
                    currency={result.currency}
                    quoteType={result.quote_type}
                  />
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
                  <p className="text-center text-xs text-slate-700 pb-4">
                    For research and educational purposes only. Not financial advice.
                  </p>
                </div>
              )}

              {!result && !loading && !error && <MarketNewsFeed />}
            </>
          )}
        </div>
      </main>

      {/* ── Mobile bottom nav (hidden on md+) ── */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-30
                   bg-[#0a1120]/97 backdrop-blur-md border-t border-slate-800/80
                   grid grid-cols-3"
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        <button
          onClick={() => switchView('analysis')}
          className={`flex flex-col items-center justify-center gap-1 py-3 min-h-[52px]
                      transition-colors cursor-pointer
                      ${view === 'analysis' ? 'text-blue-400' : 'text-slate-500 active:text-slate-300'}`}
        >
          <IconChart />
          <span className="text-[10px] font-medium tracking-wide">Analysis</span>
        </button>
        <button
          onClick={() => switchView('rankings')}
          className={`flex flex-col items-center justify-center gap-1 py-3 min-h-[52px]
                      transition-colors cursor-pointer
                      ${view === 'rankings' ? 'text-blue-400' : 'text-slate-500 active:text-slate-300'}`}
        >
          <IconBars />
          <span className="text-[10px] font-medium tracking-wide">Rankings</span>
        </button>
        <button
          onClick={() => setShowWatchlist(true)}
          className="flex flex-col items-center justify-center gap-1 py-3 min-h-[52px]
                     text-slate-500 active:text-slate-300 transition-colors cursor-pointer"
        >
          <IconStar />
          <span className="text-[10px] font-medium tracking-wide">Watchlist</span>
        </button>
      </nav>

      {/* Watchlist drawer */}
      {showWatchlist && (
        <WatchlistPanel
          onClose={() => setShowWatchlist(false)}
          onSelect={(t) => { setShowWatchlist(false); analyze(t) }}
        />
      )}
    </div>
  )
}
