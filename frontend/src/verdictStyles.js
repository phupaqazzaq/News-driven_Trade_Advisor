// Shared verdict presentation tokens — imported by VerdictCard and BattleMode so a
// verdict never renders in two different colors depending on which screen you're on.
export const VERDICT_STYLES = {
  'BUY': {
    accent: '#05FFA1', glowClass: 'glow-mint', icon: '↑',
    badgeStyle: { background: 'rgba(5,255,161,0.08)', border: '1px solid rgba(5,255,161,0.55)', color: '#05FFA1', '--badge-glow': 'rgba(5,255,161,0.35)' },
    cardGlow: { boxShadow: '0 0 0 1px rgba(5,255,161,0.2), 0 0 40px rgba(5,255,161,0.08)' },
  },
  'WAIT': {
    accent: '#01CDFE', glowClass: 'glow-cyan', icon: '~',
    badgeStyle: { background: 'rgba(1,205,254,0.08)', border: '1px solid rgba(1,205,254,0.55)', color: '#01CDFE', '--badge-glow': 'rgba(1,205,254,0.32)' },
    cardGlow: { boxShadow: '0 0 0 1px rgba(1,205,254,0.18), 0 0 36px rgba(1,205,254,0.07)' },
  },
  'SELL / AVOID': {
    accent: '#FF355E', glowClass: 'glow-red', icon: '↓',
    badgeStyle: { background: 'rgba(255,53,94,0.08)', border: '1px solid rgba(255,53,94,0.55)', color: '#FF355E', '--badge-glow': 'rgba(255,53,94,0.32)' },
    cardGlow: { boxShadow: '0 0 0 1px rgba(255,53,94,0.18), 0 0 36px rgba(255,53,94,0.07)' },
  },
}

export const verdictStyle = (verdict) => VERDICT_STYLES[verdict] ?? VERDICT_STYLES['WAIT']
