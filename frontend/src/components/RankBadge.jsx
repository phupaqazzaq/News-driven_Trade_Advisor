export default function RankBadge({ rank, rankChange }) {
  if (!rank) return null

  const arrow = rankChange > 0 ? '▲' : rankChange < 0 ? '▼' : '─'
  const changeColor =
    rankChange > 0 ? 'text-emerald-400' :
    rankChange < 0 ? 'text-red-400' :
    'text-slate-500'
  const changeText = rankChange !== 0 ? ` ${rankChange > 0 ? '+' : ''}${rankChange}` : ''

  return (
    <span className="inline-flex items-center gap-0.5 text-xs font-mono px-2 py-0.5 rounded
                     bg-slate-700/60 border border-slate-600 text-slate-300">
      #{rank}
      <span className={changeColor}>{arrow}{changeText}</span>
    </span>
  )
}
