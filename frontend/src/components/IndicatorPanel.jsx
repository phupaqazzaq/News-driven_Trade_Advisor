const VOTE_STYLE = {
  1:    { dot: '#A7F070', text: '#A7F070', label: 'BULL' },
  0:    { dot: '#FFCD75', text: '#FFCD75', label: 'NEUT' },
  '-1': { dot: '#B13E53', text: '#B13E53', label: 'BEAR' },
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
    <div className="pixel-box p-4 md:p-5" style={{ background: 'var(--px-surface)' }}>
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-head text-sm" style={{ color: 'var(--px-text)' }}>INDICATORS</h3>
        <div className="flex gap-3 text-xs font-mono font-medium">
          <span style={{ color: '#A7F070' }}>{bullish} BULL</span>
          <span style={{ color: '#FFCD75' }}>{neutral} NEUT</span>
          <span style={{ color: '#B13E53' }}>{bearish} BEAR</span>
        </div>
      </div>

      {/* Distribution bar — segmented */}
      <div className="flex h-3 mb-4 gap-px">
        {Array.from({ length: total }, (_, i) => {
          const color = i < bullish ? '#A7F070' : i < bullish + neutral ? '#FFCD75' : '#B13E53'
          return <div key={i} className="flex-1" style={{ background: color }} />
        })}
      </div>

      <div className="md:grid md:grid-cols-2 md:gap-x-5">
        {votes.map(v => {
          const s = VOTE_STYLE[v.vote] ?? VOTE_STYLE[0]
          return (
            <div key={v.name} className="flex items-center gap-3 py-2.5"
                 style={{ borderBottom: '2px solid rgba(86,108,134,0.3)' }}>
              <div className="w-3 h-3 shrink-0" style={{ background: s.dot }} />
              <span className="font-mono text-xs font-medium w-14 shrink-0" style={{ color: 'var(--px-dim)' }}>{v.name}</span>
              <span className="text-sm flex-1 leading-tight" style={{ color: 'var(--px-text)' }}>{v.label}</span>
              {v.value != null && (
                <span className="font-mono text-xs tabular-nums" style={{ color: 'var(--px-dim)' }}>{fmt(v.value)}</span>
              )}
              <span className="font-head text-[11px] w-12 text-right" style={{ color: s.text }}>{s.label}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
