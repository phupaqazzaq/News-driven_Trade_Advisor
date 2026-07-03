import { useState, useEffect } from 'react'
import { getMarketNews } from '../api'

const SENTIMENT_STYLE = {
  bullish: { dot: '#A7F070', text: '#A7F070', label: 'BULL' },
  bearish: { dot: '#B13E53', text: '#B13E53', label: 'BEAR' },
  neutral: { dot: '#FFCD75', text: '#FFCD75', label: 'NEUT' },
}

const IMPACT_STYLE = {
  HIGH:   { color: '#B13E53' },
  MEDIUM: { color: '#FFCD75' },
  LOW:    { color: 'var(--px-dim)' },
}

function greeting() {
  const h = new Date().getHours()
  if (h < 12) return 'GOOD MORNING'
  if (h < 17) return 'GOOD AFTERNOON'
  return 'GOOD EVENING'
}

function timeAgo(hours) {
  if (hours == null) return ''
  if (hours < 1)  return `${Math.round(hours * 60)}m ago`
  if (hours < 24) return `${Math.round(hours)}h ago`
  return `${Math.round(hours / 24)}d ago`
}

function NewsCard({ article }) {
  const s      = SENTIMENT_STYLE[article.sentiment] ?? SENTIMENT_STYLE.neutral
  const impact = article.impact_weight ?? 'LOW'
  const imp    = IMPACT_STYLE[impact]
  return (
    <a href={article.url || '#'} target="_blank" rel="noopener noreferrer"
       className="flex flex-col gap-2.5 p-4 pixel-box transition-none cursor-pointer"
       style={{ background: 'var(--px-surface)' }}
       onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--px-cyan)'}
       onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--px-border)'}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs truncate" style={{ color: 'var(--px-muted)' }}>{article.source}</span>
        <div className="flex items-center gap-1.5 shrink-0">
          {impact !== 'LOW' && (
            <span className="font-head text-[10px] px-1.5 py-0.5" style={{ color: imp.color, border: `2px solid ${imp.color}` }}>
              {impact}
            </span>
          )}
          <span className="text-xs" style={{ color: 'var(--px-dim)' }}>{timeAgo(article.hours_ago)}</span>
        </div>
      </div>

      <p className="text-sm leading-snug line-clamp-3 flex-1" style={{ color: 'var(--px-text)' }}>
        {article.headline}
      </p>

      <div className="flex items-center gap-2 mt-auto">
        <span className="w-2.5 h-2.5 shrink-0" style={{ background: s.dot }} />
        <span className="font-head text-[10px]" style={{ color: s.text }}>{s.label}</span>
        {article.confidence != null && (
          <span className="text-xs ml-auto font-mono" style={{ color: 'var(--px-dim)' }}>
            {Math.round(article.confidence * 100)}%
          </span>
        )}
      </div>
    </a>
  )
}

function SkeletonCard() {
  return (
    <div className="flex flex-col gap-2.5 p-4 pixel-box" style={{ background: 'var(--px-surface)' }}>
      <div className="h-3 w-1/3" style={{ background: 'var(--px-border)' }} />
      <div className="space-y-1.5 flex-1">
        {[1, 0.8, 0.6].map((w, i) => (
          <div key={i} className="h-3" style={{ background: 'var(--px-border)', width: `${w*100}%`, opacity: 0.6 }} />
        ))}
      </div>
      <div className="h-2.5 w-1/4" style={{ background: 'var(--px-border)', opacity: 0.4 }} />
    </div>
  )
}

export default function MarketNewsFeed() {
  const [articles, setArticles] = useState([])
  const [loading, setLoading]   = useState(true)

  useEffect(() => {
    getMarketNews()
      .then(d => setArticles(d.articles ?? []))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const bullish = articles.filter(a => a.sentiment === 'bullish').length
  const bearish = articles.filter(a => a.sentiment === 'bearish').length
  const neutral = articles.filter(a => a.sentiment === 'neutral').length
  const total   = articles.length

  return (
    <div className="mt-4 animate-fade-in">
      <div className="mb-5 px-5 py-5 pixel-box" style={{ background: 'var(--px-surface)' }}>
        <h2 className="font-pixel text-base md:text-lg mb-3" style={{ color: 'var(--px-green)' }}>{greeting()}</h2>
        <p className="text-sm" style={{ color: 'var(--px-muted)' }}>
          What's moving markets — geopolitics, economics, and macro trends.
        </p>

        {!loading && total > 0 && (
          <div className="flex items-center gap-3 mt-4 flex-wrap">
            <span className="font-head text-[11px] uppercase tracking-wider" style={{ color: 'var(--px-dim)' }}>Mood</span>
            <span className="font-mono text-sm font-medium" style={{ color: '#A7F070' }}>{bullish} BULL</span>
            <span className="font-mono text-sm font-medium" style={{ color: '#FFCD75' }}>{neutral} NEUT</span>
            <span className="font-mono text-sm font-medium" style={{ color: '#B13E53' }}>{bearish} BEAR</span>
            <div className="flex-1 h-3 flex gap-px min-w-[80px]" style={{ background: 'rgba(86,108,134,0.3)' }}>
              {Array.from({ length: total }, (_, i) => {
                const color = i < bullish ? '#A7F070' : i < bullish + neutral ? '#FFCD75' : '#B13E53'
                return <div key={i} className="flex-1" style={{ background: color }} />
              })}
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {loading
          ? Array.from({ length: 9 }, (_, i) => <SkeletonCard key={i} />)
          : articles.slice(0, 18).map((a, i) => <NewsCard key={i} article={a} />)
        }
      </div>

      {!loading && total === 0 && (
        <p className="text-center py-12 font-head text-sm" style={{ color: 'var(--px-dim)' }}>
          NO SIGNAL — CHECK CONNECTION
        </p>
      )}

      <p className="text-center text-sm mt-6 pb-2" style={{ color: 'var(--px-dim)' }}>
        Enter a ticker above for a full BUY / WAIT / SELL analysis
      </p>
    </div>
  )
}
