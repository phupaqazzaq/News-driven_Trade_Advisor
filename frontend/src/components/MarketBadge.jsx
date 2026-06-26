export default function MarketBadge({ market }) {
  if (market === 'TH') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full"
            style={{ background: 'rgba(61,224,224,0.1)', border: '1px solid rgba(61,224,224,0.4)', color: 'var(--bio-cyan)' }}>
        🇹🇭 SET
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full"
          style={{ background: 'rgba(30,58,44,0.6)', border: '1px solid var(--bio-border)', color: 'var(--bio-muted)' }}>
      🇺🇸 US
    </span>
  )
}
