import { useState, useEffect } from 'react'
import TickerSearch from './components/TickerSearch'
import VerdictCard from './components/VerdictCard'
import PriceChart from './components/PriceChart'
import IndicatorPanel from './components/IndicatorPanel'
import KeyDrivers from './components/KeyDrivers'
import NewsReferences from './components/NewsReferences'
import WatchlistPanel from './components/WatchlistPanel'
import AnalystPanel from './components/AnalystPanel'
import RankingsPage from './components/RankingsPage'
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

export default function App() {
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [showWatchlist, setShowWatchlist] = useState(false)
  const [loadingStep, setLoadingStep] = useState(0)
  const [view, setView] = useState('analysis')  // 'analysis' | 'rankings'
  const [rankInfo, setRankInfo] = useState(null) // latest rank for current ticker

  useEffect(() => {
    if (!loading) return
    setLoadingStep(0)
    const id = setInterval(() => setLoadingStep(s => (s + 1) % LOADING_STEPS.length), 3500)
    return () => clearInterval(id)
  }, [loading])

  const analyze = async (ticker) => {
    setLoading(true)
    setError(null)
    setResult(null)
    setRankInfo(null)
    setView('analysis')
    try {
      const data = await api.analyze(ticker)
      setResult(data)
      // Fetch rank silently — failure is non-critical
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
    setView('analysis')
    analyze(ticker)
  }

  return (
    <div className="min-h-screen bg-slate-900 text-white">

      {/* Header */}
      <header className="sticky top-0 z-30 bg-slate-900/95 backdrop-blur border-b border-slate-800 px-6 py-3">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="text-xl font-bold">📈 Trade Advisor</span>
            <span className="text-xs text-slate-500 bg-slate-800 px-2 py-0.5 rounded font-mono">BETA</span>
          </div>
          <nav className="flex items-center gap-2">
            <button
              onClick={() => setView('analysis')}
              className={`text-sm px-3 py-1.5 rounded-lg border transition-colors
                ${view === 'analysis'
                  ? 'bg-blue-600/20 border-blue-500 text-blue-300'
                  : 'border-slate-700 text-slate-400 hover:border-slate-500 hover:text-white'}`}
            >
              Analysis
            </button>
            <button
              onClick={() => setView('rankings')}
              className={`text-sm px-3 py-1.5 rounded-lg border transition-colors
                ${view === 'rankings'
                  ? 'bg-blue-600/20 border-blue-500 text-blue-300'
                  : 'border-slate-700 text-slate-400 hover:border-slate-500 hover:text-white'}`}
            >
              📊 Rankings
            </button>
            <button
              onClick={() => setShowWatchlist(true)}
              className="text-sm text-slate-400 hover:text-white flex items-center gap-1.5
                         px-3 py-1.5 rounded-lg border border-slate-700 hover:border-slate-500
                         transition-colors"
            >
              ☆ Watchlist
            </button>
          </nav>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">

        {/* Rankings view */}
        {view === 'rankings' && (
          <RankingsPage onSelectTicker={handleRankingSelect} />
        )}

        {/* Analysis view */}
        {view === 'analysis' && (
        <>
        {/* Search */}
        <div className="mb-8">
          <TickerSearch onAnalyze={analyze} loading={loading} />
        </div>

        {/* Loading */}
        {loading && (
          <div className="flex flex-col items-center justify-center py-24 gap-4">
            <div className="w-10 h-10 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
            <p
              key={loadingStep}
              className="text-slate-300 text-sm animate-fade"
            >
              {LOADING_STEPS[loadingStep]}
            </p>
            <p className="text-slate-600 text-xs">Usually 10–30 seconds on first run</p>
          </div>
        )}

        {/* Error */}
        {error && !loading && (
          <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-5 text-red-400 max-w-xl mx-auto text-center">
            <p className="text-lg mb-1">⚠ Analysis failed</p>
            <p className="text-sm text-red-300/80">{error}</p>
          </div>
        )}

        {/* Dashboard */}
        {result && !loading && (
          <div className="space-y-5 animate-fade-in">

            {/* Verdict — full width */}
            <VerdictCard
              result={result}
              onWatchlistChange={() => {}}
              rankInfo={rankInfo}
            />

            {/* Analyst panel — shown when coverage exists */}
            <AnalystPanel
              analyst={result.analyst}
              currency={result.currency}
              quoteType={result.quote_type}
            />

            {/* Two-column grid */}
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">

              {/* Left column */}
              <div className="lg:col-span-3 space-y-5">
                <PriceChart ticker={result.ticker} currency={result.currency} />
                <IndicatorPanel votes={result.technical?.votes} />
              </div>

              {/* Right column */}
              <div className="lg:col-span-2 space-y-5">
                <KeyDrivers articles={result.articles} />
                <NewsReferences articles={result.articles} />
              </div>
            </div>

            {/* Disclaimer */}
            <p className="text-center text-xs text-slate-700 pb-4">
              For research and educational purposes only. Not financial advice.
            </p>
          </div>
        )}

        {/* Empty state */}
        {!result && !loading && !error && (
          <div className="mt-16 text-center">
            <p className="text-6xl mb-4">📊</p>
            <p className="text-xl text-slate-400 mb-2">Enter a ticker to get your trade signal</p>
            <p className="text-sm text-slate-600">
              Powered by 7 technical indicators · FinBERT news sentiment · macro analysis
            </p>
          </div>
        )}
        </>
        )}
      </main>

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
