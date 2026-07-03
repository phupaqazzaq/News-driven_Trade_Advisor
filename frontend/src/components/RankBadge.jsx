export default function RankBadge({ rank, rankChange }) {
  if (!rank) return null

  const arrow       = rankChange > 0 ? '▲' : rankChange < 0 ? '▼' : '─'
  const changeColor = rankChange > 0 ? '#05FFA1' : rankChange < 0 ? '#FF355E' : 'rgba(185,103,255,0.4)'
  const changeText  = rankChange !== 0 ? ` ${rankChange > 0 ? '+' : ''}${rankChange}` : ''

  return (
    <span className="inline-flex items-center gap-0.5 text-xs font-mono px-2 py-0.5 rounded"
          style={{ background: 'rgba(185,103,255,0.08)', border: '1px solid rgba(185,103,255,0.28)', color: 'rgba(185,103,255,0.75)' }}>
      #{rank}
      <span style={{ color: changeColor }}>{arrow}{changeText}</span>
    </span>
  )
}
