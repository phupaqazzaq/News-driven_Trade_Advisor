import { useState, useEffect } from 'react'
import { getMarketNews } from '../api'
import MoodRing from './MoodRing'

const SENTIMENT_STYLE = {
  bullish: { dot: '#05FFA1', text: '#05FFA1', label: 'Bullish' },
  bearish: { dot: '#FF355E', text: '#FF355E', label: 'Bearish' },
  neutral: { dot: '#01CDFE', text: '#01CDFE', label: 'Neutral' },
}

const IMPACT_STYLE = {
  HIGH:   { color: '#FF355E', bg: 'rgba(255,53,94,0.1)',  border: 'rgba(255,53,94,0.3)' },
  MEDIUM: { color: '#FF9E4F', bg: 'rgba(255,158,79,0.1)', border: 'rgba(255,158,79,0.3)' },
  LOW:    { color: 'rgba(185,103,255,0.4)', bg: 'transparent', border: 'transparent' },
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

function NewsCard({ article }) {
  const s      = SENTIMENT_STYLE[article.sentiment] ?? SENTIMENT_STYLE.neutral
  const impact = article.impact_weight ?? 'LOW'
  const imp    = IMPACT_STYLE[impact]
  return (
    <a href={article.url || '#'} target="_blank" rel="noopener noreferrer"
       className="flex flex-col gap-2.5 p-4 rounded-2xl transition-all cursor-pointer"
       style={{ background: 'rgba(19,0,40,0.75)', border: '1px solid rgba(185,103,255,0.18)' }}
       onMouseEnter={e => { e.currentTarget.style.borderColor = 'rgba(255,113,206,0.45)'; e.currentTarget.style.boxShadow = '0 0 16px rgba(255,113,206,0.12)' }}
       onMouseLeave={e => { e.currentTarget.style.borderColor = 'rgba(185,103,255,0.18)'; e.currentTarget.style.boxShadow = 'none' }}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold truncate"
              style={{ color: '#C79BFF', textShadow: '0 0 10px rgba(185,103,255,0.75)' }}>
          {article.source}
        </span>
        <div className="flex items-center gap-1.5 shrink-0">
          {impact !== 'LOW' && (
            <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded"
                  style={{ color: imp.color, background: imp.bg, border: `1px solid ${imp.border}`,
                           textShadow: `0 0 9px ${imp.color}` }}>
              {impact}
            </span>
          )}
          <span className="text-xs font-mono"
                style={{ color: '#7FE9FF', textShadow: '0 0 9px rgba(1,205,254,0.7)' }}>
            {timeAgo(article.hours_ago)}
          </span>
        </div>
      </div>

      <p className="text-sm leading-snug line-clamp-3 flex-1" style={{ color: 'rgba(240,228,255,0.94)' }}>
        {article.headline}
      </p>

      <div className="flex items-center gap-1.5 mt-auto">
        <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: s.dot, boxShadow: `0 0 6px ${s.dot}` }} />
        <span className="text-xs font-bold" style={{ color: s.text, textShadow: `0 0 10px ${s.dot}` }}>
          {s.label}
        </span>
        {article.confidence != null && (
          <span className="text-xs font-mono font-bold ml-auto"
                style={{ color: s.text, textShadow: `0 0 10px ${s.dot}` }}>
            {Math.round(article.confidence * 100)}%
          </span>
        )}
      </div>
    </a>
  )
}

function SkeletonCard() {
  return (
    <div className="flex flex-col gap-2.5 p-4 rounded-2xl"
         style={{ background: 'rgba(19,0,40,0.6)', border: '1px solid rgba(185,103,255,0.1)' }}>
      <div className="h-2.5 rounded animate-pulse w-1/3" style={{ background: 'rgba(185,103,255,0.15)' }} />
      <div className="space-y-1.5 flex-1">
        {[1, 0.8, 0.6].map((w, i) => (
          <div key={i} className="h-3 rounded animate-pulse" style={{ background: 'rgba(185,103,255,0.12)', width: `${w*100}%` }} />
        ))}
      </div>
      <div className="h-2 rounded animate-pulse w-1/4" style={{ background: 'rgba(185,103,255,0.1)' }} />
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

  // Prefer HIGH-impact stories, but fall back to the most confident of whatever we
  // have — plenty of days return zero HIGH articles, and an orb that silently does
  // nothing on click reads as broken.
  const byConfidence = (a, b) => (b.confidence ?? 0) - (a.confidence ?? 0)
  const highImpact   = articles.filter(a => a.impact_weight === 'HIGH').sort(byConfidence)
  const topDrivers   = (highImpact.length ? highImpact : [...articles].sort(byConfidence)).slice(0, 2)

  // Per-sentiment headlines so each band of the orb can show what's behind it.
  const driversFor = (sentiment) =>
    articles.filter(a => a.sentiment === sentiment).sort(byConfidence).slice(0, 2)
  const drivers = {
    bullish: driversFor('bullish'),
    neutral: driversFor('neutral'),
    bearish: driversFor('bearish'),
  }

  const total    = articles.length || 1
  const bullPct  = (bullish / total) * 100
  const neutPct  = ((bullish + neutral) / total) * 100

  return (
    <div className="mt-4 animate-fade-in">
      <div className="vice-card mb-5 px-10 py-6 rounded-2xl">
        {/* Left column stretches to the orb's height and pins the greeting to the top
            with the supporting copy pushed to the bottom (md:mt-auto), so the text
            spans the card instead of bunching up against the script line. */}
        <div className="flex flex-col md:flex-row gap-5 md:gap-12">
          <div className="flex-1 min-w-0 flex flex-col md:-mt-2">
            {/* `relative top-*` not a margin: this h2 sits in a flex column whose
                height is stretch-linked to the orb, so changing its box re-flows the
                subtitle and mood row with it. Offsetting it visually leaves them put.
                md: only — mobile stacks with just mb-4 beneath the greeting, so the same
                nudge there drops the script text straight onto the subtitle. */}
            <h2 className="font-script text-5xl md:text-6xl mb-4 leading-[1.15] md:relative md:top-7"
                style={{ color: '#FF71CE', textShadow: '0 0 18px rgba(255,113,206,0.85), 0 0 46px rgba(255,113,206,0.4)' }}>
              {greeting()}
            </h2>

            <div className="md:mt-16 md:pb-1">
            <p className="text-sm md:text-base leading-relaxed"
               style={{ color: 'rgba(240,228,255,0.9)', textShadow: '0 0 12px rgba(185,103,255,0.45)' }}>
              What's moving markets — geopolitics, economics, and macro trends.
            </p>

            {!loading && articles.length > 0 && (
              <div className="flex items-center gap-3 mt-4 flex-wrap">
                <span className="text-[10px] font-bold uppercase tracking-[0.22em]"
                      style={{ color: 'rgba(214,190,255,0.85)' }}>
                  Market mood
                </span>
                <span className="text-sm font-bold" style={{ color: '#05FFA1', textShadow: '0 0 11px rgba(5,255,161,0.8)' }}>{bullish} bullish</span>
                <span className="text-sm font-bold" style={{ color: '#01CDFE', textShadow: '0 0 11px rgba(1,205,254,0.8)' }}>{neutral} neutral</span>
                <span className="text-sm font-bold" style={{ color: '#FF355E', textShadow: '0 0 11px rgba(255,53,94,0.8)' }}>{bearish} bearish</span>
                {/* Feathered stops rather than butted solid blocks, so the bar reads
                    like the ring instead of a pie chart with hard seams. */}
                <div className="flex-1 h-1.5 rounded-full min-w-[80px]"
                     style={{ background: `linear-gradient(90deg,
                       #05FFA1 0%, #05FFA1 ${bullPct - 5}%,
                       #01CDFE ${bullPct + 5}%, #01CDFE ${neutPct - 5}%,
                       #FF355E ${neutPct + 5}%, #FF355E 100%)` }} />
              </div>
            )}
            </div>
          </div>

          <div className="flex justify-center md:items-center md:pr-2">
            <MoodRing bullish={bullish} bearish={bearish} neutral={neutral}
                      total={articles.length} topDrivers={topDrivers} drivers={drivers} />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {loading
          ? Array.from({ length: 9 }, (_, i) => <SkeletonCard key={i} />)
          : articles.slice(0, 18).map((a, i) => <NewsCard key={i} article={a} />)
        }
      </div>

      {!loading && articles.length === 0 && (
        <p className="text-center py-12 text-sm" style={{ color: 'rgba(185,103,255,0.35)' }}>
          Could not load market news. Check your connection.
        </p>
      )}

      <p className="text-center text-xs mt-6 pb-2" style={{ color: 'rgba(185,103,255,0.3)' }}>
        Enter a ticker above for a full BUY / WAIT / SELL analysis
      </p>
    </div>
  )
}
