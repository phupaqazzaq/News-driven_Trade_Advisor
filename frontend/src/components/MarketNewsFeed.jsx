import { useState, useEffect } from 'react'
import { getMarketNews } from '../api'

const SENTIMENT_STYLE = {
  bullish: { dot: '#3DFFA8', text: '#3DFFA8', label: 'Bullish' },
  bearish: { dot: '#FF8FA6', text: '#FF8FA6', label: 'Bearish' },
  neutral: { dot: '#45E8E8', text: '#45E8E8', label: 'Neutral' },
}

const IMPACT_STYLE = {
  HIGH:   { color: '#FF8FA6', bg: 'rgba(255,143,166,0.1)', border: 'rgba(255,143,166,0.35)' },
  MEDIUM: { color: '#45E8E8', bg: 'rgba(69,232,232,0.1)',  border: 'rgba(69,232,232,0.35)' },
  LOW:    { color: 'var(--bio-dim)', bg: 'transparent', border: 'transparent' },
}

function greeting() {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

function timeAgo(hours) {
  if (hours == null) return ''
  if (hours < 1)  return `${Math.round(hours * 60)}m ago`
  if (hours < 24) return `${Math.round(hours)}h ago`
  return `${Math.round(hours / 24)}d ago`
}

const CARD_RADII = [
  '24px 18px 26px 20px', '20px 26px 18px 24px', '26px 20px 24px 18px',
]

function NewsCard({ article, idx }) {
  const s      = SENTIMENT_STYLE[article.sentiment] ?? SENTIMENT_STYLE.neutral
  const impact = article.impact_weight ?? 'LOW'
  const imp    = IMPACT_STYLE[impact]
  return (
    <a href={article.url || '#'} target="_blank" rel="noopener noreferrer"
       className="flex flex-col gap-2.5 p-4 transition-colors cursor-pointer"
       style={{ background: 'rgba(11,25,18,0.7)', border: '1px solid var(--bio-border)', borderRadius: CARD_RADII[idx % 3] }}
       onMouseEnter={e => e.currentTarget.style.borderColor = 'rgba(61,255,168,0.4)'}
       onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--bio-border)'}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs truncate" style={{ color: 'var(--bio-dim)' }}>{article.source}</span>
        <div className="flex items-center gap-1.5 shrink-0">
          {impact !== 'LOW' && (
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-full"
                  style={{ color: imp.color, background: imp.bg, border: `1px solid ${imp.border}` }}>
              {impact}
            </span>
          )}
          <span className="text-xs" style={{ color: 'var(--bio-dim)' }}>{timeAgo(article.hours_ago)}</span>
        </div>
      </div>

      <p className="text-sm leading-snug line-clamp-3 flex-1" style={{ color: 'var(--bio-text)' }}>
        {article.headline}
      </p>

      <div className="flex items-center gap-1.5 mt-auto">
        <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: s.dot, boxShadow: `0 0 6px ${s.dot}` }} />
        <span className="text-xs font-medium" style={{ color: s.text }}>{s.label}</span>
        {article.confidence != null && (
          <span className="text-xs ml-auto font-mono" style={{ color: 'var(--bio-dim)' }}>
            {Math.round(article.confidence * 100)}%
          </span>
        )}
      </div>
    </a>
  )
}

function SkeletonCard() {
  return (
    <div className="flex flex-col gap-2.5 p-4 rounded-3xl"
         style={{ background: 'rgba(11,25,18,0.6)', border: '1px solid var(--bio-border)' }}>
      <div className="h-2.5 rounded animate-pulse w-1/3" style={{ background: 'rgba(29,58,43,0.8)' }} />
      <div className="space-y-1.5 flex-1">
        {[1, 0.8, 0.6].map((w, i) => (
          <div key={i} className="h-3 rounded animate-pulse" style={{ background: 'rgba(29,58,43,0.7)', width: `${w*100}%` }} />
        ))}
      </div>
      <div className="h-2 rounded animate-pulse w-1/4" style={{ background: 'rgba(29,58,43,0.6)' }} />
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

  return (
    <div className="mt-4 animate-fade-in">
      <div className="bio-card mb-5 px-5 py-6 rounded-[36px_26px_38px_28px] relative overflow-hidden">
        <div className="absolute pointer-events-none"
             style={{ top: '-50px', right: '-30px', width: 180, height: 180, background: 'rgba(61,255,168,0.08)', filter: 'blur(46px)',
                      borderRadius: '42% 58% 63% 37% / 41% 44% 56% 59%' }} />
        <div className="relative">
          <h2 className="font-serif text-3xl font-semibold mb-1.5" style={{ color: 'var(--bio-text)' }}>
            {greeting()}<span style={{ color: 'var(--bio-green)' }}>.</span>
          </h2>
          <p className="font-serif italic text-sm leading-relaxed" style={{ color: 'var(--bio-muted)' }}>
            What's moving markets — geopolitics, economics, and macro trends.
          </p>

          {!loading && articles.length > 0 && (
            <div className="flex items-center gap-3 mt-4 flex-wrap">
              <span className="text-xs uppercase tracking-widest font-semibold" style={{ color: 'var(--bio-dim)' }}>Market mood</span>
              <span className="text-sm font-medium" style={{ color: '#3DFFA8' }}>{bullish} bullish</span>
              <span className="text-sm font-medium" style={{ color: '#45E8E8' }}>{neutral} neutral</span>
              <span className="text-sm font-medium" style={{ color: '#FF8FA6' }}>{bearish} bearish</span>
              <div className="flex-1 h-1.5 rounded-full overflow-hidden flex gap-px min-w-[80px]" style={{ background: 'rgba(29,58,43,0.8)' }}>
                {bullish > 0 && <div style={{ width: `${bullish/articles.length*100}%`, background: '#3DFFA8' }} />}
                {neutral > 0 && <div style={{ width: `${neutral/articles.length*100}%`, background: '#45E8E8' }} />}
                {bearish > 0 && <div style={{ width: `${bearish/articles.length*100}%`, background: '#FF8FA6' }} />}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {loading
          ? Array.from({ length: 9 }, (_, i) => <SkeletonCard key={i} />)
          : articles.slice(0, 18).map((a, i) => <NewsCard key={i} article={a} idx={i} />)
        }
      </div>

      {!loading && articles.length === 0 && (
        <p className="text-center py-12 text-sm" style={{ color: 'var(--bio-dim)' }}>
          Could not load market news. Check your connection.
        </p>
      )}

      <p className="text-center text-xs mt-6 pb-2 font-serif italic" style={{ color: 'var(--bio-dim)' }}>
        Enter a ticker above for a full BUY / WAIT / SELL analysis
      </p>
    </div>
  )
}
