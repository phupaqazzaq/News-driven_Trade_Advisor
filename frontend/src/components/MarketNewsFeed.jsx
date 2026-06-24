import { useState, useEffect } from 'react'
import { getMarketNews } from '../api'

const SENTIMENT_STYLE = {
  bullish: { dot: 'bg-emerald-500', text: 'text-emerald-400', label: 'Bullish' },
  bearish: { dot: 'bg-red-500',     text: 'text-red-400',     label: 'Bearish' },
  neutral: { dot: 'bg-amber-500',   text: 'text-amber-400',   label: 'Neutral' },
}

const IMPACT_STYLE = {
  HIGH:   'text-red-400 bg-red-400/10 border-red-400/30',
  MEDIUM: 'text-amber-400 bg-amber-400/10 border-amber-400/30',
  LOW:    'text-slate-500 bg-slate-700/40 border-slate-600',
}

function greeting() {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

function timeAgo(hours) {
  if (hours == null) return ''
  if (hours < 1) return `${Math.round(hours * 60)}m ago`
  if (hours < 24) return `${Math.round(hours)}h ago`
  return `${Math.round(hours / 24)}d ago`
}

function NewsCard({ article }) {
  const s = SENTIMENT_STYLE[article.sentiment] ?? SENTIMENT_STYLE.neutral
  const impact = article.impact_weight ?? 'LOW'
  return (
    <a
      href={article.url || '#'}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex flex-col gap-2 p-4 rounded-xl border border-slate-700/70
                 bg-slate-800/80 hover:bg-slate-700/80 hover:border-slate-600
                 transition-colors cursor-pointer"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-slate-500 truncate">{article.source}</span>
        <div className="flex items-center gap-1.5 flex-shrink-0">
          {impact !== 'LOW' && (
            <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${IMPACT_STYLE[impact]}`}>
              {impact}
            </span>
          )}
          <span className="text-xs text-slate-600">{timeAgo(article.hours_ago)}</span>
        </div>
      </div>

      <p className="text-sm text-slate-200 leading-snug group-hover:text-white transition-colors line-clamp-3">
        {article.headline}
      </p>

      <div className="flex items-center gap-1.5 mt-auto">
        <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${s.dot}`} />
        <span className={`text-xs font-medium ${s.text}`}>{s.label}</span>
        {article.confidence != null && (
          <span className="text-xs text-slate-600 ml-auto font-mono">
            {Math.round(article.confidence * 100)}%
          </span>
        )}
      </div>
    </a>
  )
}

function SkeletonCard() {
  return (
    <div className="flex flex-col gap-2 p-4 rounded-xl border border-slate-700/60 bg-slate-800/70">
      <div className="h-2.5 bg-slate-700 rounded animate-pulse w-1/3" />
      <div className="space-y-1.5">
        <div className="h-3 bg-slate-700 rounded animate-pulse" />
        <div className="h-3 bg-slate-700 rounded animate-pulse w-4/5" />
      </div>
      <div className="h-2 bg-slate-700/60 rounded animate-pulse w-1/4 mt-1" />
    </div>
  )
}

export default function MarketNewsFeed() {
  const [articles, setArticles] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getMarketNews()
      .then(d => setArticles(d.articles ?? []))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const bullish = articles.filter(a => a.sentiment === 'bullish').length
  const bearish = articles.filter(a => a.sentiment === 'bearish').length
  const neutral = articles.filter(a => a.sentiment === 'neutral').length

  return (
    <div className="mt-6 animate-fade-in">
      {/* Welcome header */}
      <div className="mb-5 px-5 py-4 rounded-2xl border border-white/10 bg-black/50 backdrop-blur-md">
        <h2 className="text-2xl font-bold text-white mb-1">{greeting()} 👋</h2>
        <p className="text-white text-sm">
          Here's what's moving markets — geopolitics, economics, and macro trends that may affect stock prices.
        </p>

        {/* Sentiment summary */}
        {!loading && articles.length > 0 && (
          <div className="flex items-center gap-3 mt-4 text-sm flex-wrap">
            <span className="text-white text-xs uppercase tracking-wider font-semibold">Market mood</span>
            <span className="text-emerald-300 font-medium">{bullish} bullish</span>
            <span className="text-amber-300 font-medium">{neutral} neutral</span>
            <span className="text-red-300 font-medium">{bearish} bearish</span>
            <div className="flex-1 h-2 rounded-full overflow-hidden bg-white/10 flex gap-px min-w-[80px]">
              {bullish > 0 && <div className="bg-emerald-400" style={{ width: `${bullish / articles.length * 100}%` }} />}
              {neutral > 0 && <div className="bg-amber-400"   style={{ width: `${neutral / articles.length * 100}%` }} />}
              {bearish > 0 && <div className="bg-red-400"     style={{ width: `${bearish / articles.length * 100}%` }} />}
            </div>
          </div>
        )}
      </div>

      {/* News grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {loading
          ? Array.from({ length: 9 }, (_, i) => <SkeletonCard key={i} />)
          : articles.slice(0, 18).map((a, i) => <NewsCard key={i} article={a} />)
        }
      </div>

      {!loading && articles.length === 0 && (
        <p className="text-center text-slate-600 py-12">Could not load market news. Check your connection.</p>
      )}

      <p className="text-center text-xs text-slate-700 mt-6">
        Enter a ticker above for a full BUY / WAIT / SELL analysis ↑
      </p>
    </div>
  )
}
