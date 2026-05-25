export default function MarketBadge({ market }) {
  if (market === 'TH') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded
                       bg-blue-500/15 border border-blue-500/40 text-blue-300">
        🇹🇭 SET
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded
                     bg-slate-600/40 border border-slate-600 text-slate-400">
      🇺🇸 US
    </span>
  )
}
