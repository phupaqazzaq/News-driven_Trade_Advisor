export default function RankBadge({ rank, rankChange }) {
  if (!rank) return null

  const arrow       = rankChange > 0 ? '▲' : rankChange < 0 ? '▼' : '─'
  const changeColor = rankChange > 0 ? '#34F5A0' : rankChange < 0 ? '#FF8FA0' : 'var(--bio-dim)'
  const changeText  = rankChange !== 0 ? ` ${rankChange > 0 ? '+' : ''}${rankChange}` : ''

  return (
    <span className="inline-flex items-center gap-0.5 text-xs font-mono px-2 py-0.5 rounded-full"
          style={{ background: 'rgba(30,58,44,0.6)', border: '1px solid var(--bio-border)', color: 'var(--bio-muted)' }}>
      #{rank}
      <span style={{ color: changeColor }}>{arrow}{changeText}</span>
    </span>
  )
}
