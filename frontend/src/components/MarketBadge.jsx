export default function MarketBadge({ market }) {
  if (market === 'TH') {
    return (
      <span className="inline-flex items-center gap-1 font-pixel text-[7px] px-2 py-1"
            style={{ background: 'var(--px-bg)', border: '2px solid var(--px-cyan)', color: 'var(--px-cyan)' }}>
        🇹🇭 SET
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1 font-pixel text-[7px] px-2 py-1"
          style={{ background: 'var(--px-bg)', border: '2px solid var(--px-border)', color: 'var(--px-muted)' }}>
      🇺🇸 US
    </span>
  )
}
