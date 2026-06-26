const VOTE_STYLE = {
  1:    { dot: '#34F5A0', text: '#34F5A0', label: 'Bullish' },
  0:    { dot: '#3DE0E0', text: '#3DE0E0', label: 'Neutral' },
  '-1': { dot: '#FF8FA0', text: '#FF8FA0', label: 'Bearish' },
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
    <div className="rounded-3xl p-4 md:p-5 backdrop-blur-sm"
         style={{ background: 'rgba(14,28,22,0.78)', border: '1px solid var(--bio-border)' }}>
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-serif text-sm font-semibold" style={{ color: 'var(--bio-text)' }}>
          Technical Indicators
        </h3>
        <div className="flex gap-3 text-xs font-mono">
          <span style={{ color: '#34F5A0' }}>{bullish} bull</span>
          <span style={{ color: '#3DE0E0' }}>{neutral} neut</span>
          <span style={{ color: '#FF8FA0' }}>{bearish} bear</span>
        </div>
      </div>

      <div className="flex h-1.5 rounded-full overflow-hidden mb-4 gap-px" style={{ background: 'rgba(30,58,44,0.6)' }}>
        {bullish > 0 && <div style={{ width: `${(bullish/total)*100}%`, background: '#34F5A0', boxShadow: '0 0 8px #34F5A080' }} />}
        {neutral > 0 && <div style={{ width: `${(neutral/total)*100}%`, background: '#3DE0E0', boxShadow: '0 0 8px #3DE0E080' }} />}
        {bearish > 0 && <div style={{ width: `${(bearish/total)*100}%`, background: '#FF8FA0', boxShadow: '0 0 8px #FF8FA080' }} />}
      </div>

      <div className="md:grid md:grid-cols-2 md:gap-x-5">
        {votes.map(v => {
          const s = VOTE_STYLE[v.vote] ?? VOTE_STYLE[0]
          return (
            <div key={v.name} className="flex items-center gap-3 py-2.5 md:[&:nth-last-child(-n+2)]:border-0"
                 style={{ borderBottom: '1px solid rgba(30,58,44,0.5)' }}>
              <div className="w-2 h-2 rounded-full shrink-0" style={{ background: s.dot, boxShadow: `0 0 8px ${s.dot}` }} />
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
