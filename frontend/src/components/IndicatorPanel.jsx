const VOTE_STYLE = {
  1:    { dot: '#3DFFA8', text: '#3DFFA8', label: 'Bullish' },
  0:    { dot: '#45E8E8', text: '#45E8E8', label: 'Neutral' },
  '-1': { dot: '#FF8FA6', text: '#FF8FA6', label: 'Bearish' },
}

function fmt(v) {
  if (v == null || isNaN(v)) return ''
  if (Math.abs(v) >= 1000) return v.toFixed(0)
  if (Math.abs(v) >= 10)   return v.toFixed(1)
  return v.toFixed(2)
}

export default function IndicatorPanel({ votes }) {
  if (!votes?.length) return null

  const bullish = votes.filter(v => v.vote === 1).length
  const bearish = votes.filter(v => v.vote === -1).length
  const neutral = votes.filter(v => v.vote === 0).length
  const total   = votes.length

  return (
    <div className="bio-card rounded-[28px_34px_26px_32px] p-4 md:p-5">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-serif text-base font-semibold" style={{ color: 'var(--bio-text)' }}>
          Technical Indicators
        </h3>
        <div className="flex gap-3 text-xs font-mono">
          <span style={{ color: '#3DFFA8' }}>{bullish} bull</span>
          <span style={{ color: '#45E8E8' }}>{neutral} neut</span>
          <span style={{ color: '#FF8FA6' }}>{bearish} bear</span>
        </div>
      </div>

      <div className="flex h-1.5 rounded-full overflow-hidden mb-4 gap-px" style={{ background: 'rgba(29,58,43,0.6)' }}>
        {bullish > 0 && <div className="rounded-full" style={{ width: `${(bullish/total)*100}%`, background: '#3DFFA8' }} />}
        {neutral > 0 && <div className="rounded-full" style={{ width: `${(neutral/total)*100}%`, background: '#45E8E8' }} />}
        {bearish > 0 && <div className="rounded-full" style={{ width: `${(bearish/total)*100}%`, background: '#FF8FA6' }} />}
      </div>

      <div className="md:grid md:grid-cols-2 md:gap-x-5">
        {votes.map(v => {
          const s = VOTE_STYLE[v.vote] ?? VOTE_STYLE[0]
          return (
            <div key={v.name} className="flex items-center gap-3 py-2.5 md:[&:nth-last-child(-n+2)]:border-0"
                 style={{ borderBottom: '1px solid rgba(29,58,43,0.5)' }}>
              <div className="w-2 h-2 shrink-0"
                   style={{ background: s.dot, boxShadow: `0 0 6px ${s.dot}`, borderRadius: '42% 58% 55% 45% / 48% 45% 55% 52%' }} />
              <span className="text-xs font-mono w-14 shrink-0" style={{ color: 'var(--bio-dim)' }}>{v.name}</span>
              <span className="text-sm flex-1 leading-tight" style={{ color: 'var(--bio-text)' }}>{v.label}</span>
              {v.value != null && (
                <span className="text-xs font-mono tabular-nums" style={{ color: 'var(--bio-dim)' }}>{fmt(v.value)}</span>
              )}
              <span className="text-xs font-medium w-12 text-right" style={{ color: s.text }}>{s.label}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
