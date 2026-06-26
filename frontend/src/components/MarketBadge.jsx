export default function MarketBadge({ market }) {
  if (market === 'TH') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded"
            style={{ background: 'rgba(1,205,254,0.08)', border: '1px solid rgba(1,205,254,0.35)', color: '#01CDFE' }}>
        🇹🇭 SET
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded"
          style={{ background: 'rgba(185,103,255,0.08)', border: '1px solid rgba(185,103,255,0.3)', color: 'rgba(185,103,255,0.7)' }}>
      🇺🇸 US
    </span>
  )
}
