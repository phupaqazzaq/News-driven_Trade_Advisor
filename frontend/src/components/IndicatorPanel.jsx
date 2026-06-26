const VOTE_STYLE = {
  1:    { dot: '#05FFA1', text: '#05FFA1', label: 'Bullish' },
  0:    { dot: '#FF71CE', text: '#FF71CE', label: 'Neutral' },
  '-1': { dot: '#FF355E', text: '#FF355E', label: 'Bearish' },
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
  const neutral  = votes.filter(v => v.vote === 0).length
  const total    = votes.length

  return (
    <div className="rounded-2xl p-4 md:p-5 backdrop-blur-sm"
         style={{ background: 'rgba(19,0,40,0.75)', border: '1px solid rgba(185,103,255,0.2)' }}>

      <div className="flex items-center justify-between mb-3">
        <h3 className="font-pixel text-[9px] uppercase tracking-widest" style={{ color: 'rgba(185,103,255,0.6)' }}>
          Technical Indicators
        </h3>
        <div className="flex gap-3 text-xs font-mono">
          <span style={{ color: '#05FFA1' }}>{bullish} bull</span>
          <span style={{ color: '#FF71CE' }}>{neutral} neut</span>
          <span style={{ color: '#FF355E' }}>{bearish} bear</span>
        </div>
      </div>

      {/* Distribution bar */}
      <div className="flex h-1.5 rounded-full overflow-hidden mb-4 gap-px"
           style={{ background: 'rgba(185,103,255,0.1)' }}>
        {bullish > 0 && <div style={{ width: `${(bullish/total)*100}%`, background: '#05FFA1', boxShadow: '0 0 6px #05FFA150' }} />}
        {neutral > 0 && <div style={{ width: `${(neutral/total)*100}%`, background: '#FF71CE', boxShadow: '0 0 6px #FF71CE50' }} />}
        {bearish > 0 && <div style={{ width: `${(bearish/total)*100}%`, background: '#FF355E', boxShadow: '0 0 6px #FF355E50' }} />}
      </div>

      <div className="md:grid md:grid-cols-2 md:gap-x-4">
        {votes.map(v => {
          const s = VOTE_STYLE[v.vote] ?? VOTE_STYLE[0]
          return (
            <div key={v.name}
                 className="flex items-center gap-3 py-2.5 md:[&:nth-last-child(-n+2)]:border-0"
                 style={{ borderBottom: '1px solid rgba(185,103,255,0.1)' }}>
              <div className="w-2 h-2 rounded-full shrink-0" style={{ background: s.dot, boxShadow: `0 0 6px ${s.dot}` }} />
              <span className="text-xs font-mono w-14 shrink-0" style={{ color: 'rgba(1,205,254,0.7)' }}>{v.name}</span>
              <span className="text-sm flex-1 leading-tight" style={{ color: 'rgba(232,213,255,0.7)' }}>{v.label}</span>
              {v.value != null && (
                <span className="text-xs font-mono tabular-nums" style={{ color: 'rgba(185,103,255,0.4)' }}>{fmt(v.value)}</span>
              )}
              <span className="text-xs font-medium w-12 text-right" style={{ color: s.text }}>{s.label}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
