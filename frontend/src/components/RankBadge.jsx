export default function RankBadge({ rank, rankChange }) {
  if (!rank) return null

  const arrow       = rankChange > 0 ? '▲' : rankChange < 0 ? '▼' : '='
  const changeColor = rankChange > 0 ? '#A7F070' : rankChange < 0 ? '#B13E53' : 'var(--px-dim)'
  const changeText  = rankChange !== 0 ? ` ${rankChange > 0 ? '+' : ''}${rankChange}` : ''

  return (
    <span className="inline-flex items-center gap-1 font-pixel text-[7px] px-2 py-1"
          style={{ background: 'var(--px-bg)', border: '2px solid var(--px-border)', color: 'var(--px-muted)' }}>
      #{rank}
      <span style={{ color: changeColor }}>{arrow}{changeText}</span>
    </span>
  )
}
