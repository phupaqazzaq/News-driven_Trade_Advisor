export default function MarketBadge({ market }) {
  if (market === 'TH') {
    return (
      <span className="inline-flex items-center gap-1 font-head text-[10px] px-2 py-0.5"
            style={{ background: 'var(--px-bg)', border: '2px solid var(--px-cyan)', color: 'var(--px-cyan)' }}>
        🇹🇭 SET
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1 font-head text-[10px] px-2 py-0.5"
          style={{ background: 'var(--px-bg)', border: '2px solid var(--px-border)', color: 'var(--px-muted)' }}>
      🇺🇸 US
    </span>
  )
}
