import { useEffect, useState } from 'react'
import {
  ResponsiveContainer, ComposedChart, Line, Area, XAxis, YAxis,
  CartesianGrid, Tooltip, Legend,
} from 'recharts'
import { getChart } from '../api'

const PERIODS = ['1mo', '3mo', '6mo', '1y', '2y']

const CustomTooltip = ({ active, payload, label, currSymbol }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="p-3 text-xs shadow-xl rounded-2xl"
         style={{ background: 'var(--bio-raised)', border: '1px solid var(--bio-border)' }}>
      <p className="mb-1" style={{ color: 'var(--bio-muted)' }}>{label}</p>
      {payload.filter(p => p.dataKey !== 'closeArea').map(p => p.value != null && (
        <p key={p.dataKey} style={{ color: p.color }}>
          {p.name}: {currSymbol}{Number(p.value).toFixed(2)}
        </p>
      ))}
    </div>
  )
}

export default function PriceChart({ ticker, currency }) {
  const currSymbol = currency === 'THB' ? '฿' : '$'
  const [data, setData]       = useState(null)
  const [period, setPeriod]   = useState('6mo')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!ticker) return
    setLoading(true)
    getChart(ticker, period)
      .then(res => setData(res.dates.map((d, i) => ({
        date: d, close: res.close[i], closeArea: res.close[i], sma50: res.sma50[i], sma200: res.sma200[i],
      }))))
      .catch(() => setData(null))
      .finally(() => setLoading(false))
  }, [ticker, period])

  const tickInterval = { '1mo': 4, '3mo': 8, '6mo': 15, '1y': 30, '2y': 60 }[period] ?? 15

  return (
    <div className="bio-card rounded-[32px_26px_34px_28px] p-4 md:p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-serif text-base font-semibold" style={{ color: 'var(--bio-text)' }}>Price Chart</h3>
        <div className="flex gap-1">
          {PERIODS.map(p => (
            <button key={p} onClick={() => setPeriod(p)}
              className="text-xs px-2.5 py-1 rounded-full transition-colors cursor-pointer font-mono"
              style={period === p
                ? { background: 'rgba(61,255,168,0.12)', border: '1px solid rgba(61,255,168,0.5)', color: 'var(--bio-green)' }
                : { background: 'rgba(29,58,43,0.5)', border: '1px solid var(--bio-border)', color: 'var(--bio-muted)' }}>
              {p}
            </button>
          ))}
        </div>
      </div>

      {loading && (
        <div className="h-56 flex items-center justify-center text-sm" style={{ color: 'var(--bio-dim)' }}>Loading chart…</div>
      )}

      {!loading && data && (
        <ResponsiveContainer width="100%" height={240}>
          <ComposedChart data={data} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
            <defs>
              <linearGradient id="bioClose" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%"   stopColor="#3DFFA8" stopOpacity={0.18} />
                <stop offset="100%" stopColor="#3DFFA8" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(29,58,43,0.6)" />
            <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#4F7060' }} tickLine={false} axisLine={false}
              interval={tickInterval} tickFormatter={d => { const [, m, day] = d.split('-'); return `${m}/${day}` }} />
            <YAxis tick={{ fontSize: 10, fill: '#4F7060' }} tickLine={false} axisLine={false} width={55}
              tickFormatter={v => `${currSymbol}${v.toFixed(0)}`} domain={['auto', 'auto']} />
            <Tooltip content={<CustomTooltip currSymbol={currSymbol} />} />
            <Legend wrapperStyle={{ fontSize: 11, color: '#85AD9A', paddingTop: 8 }} iconType="line" />
            <Area type="monotone" dataKey="closeArea" legendType="none" tooltipType="none"
                  fill="url(#bioClose)" stroke="none" connectNulls />
            <Line type="monotone" dataKey="close"  name="Price"   stroke="#EAF7F0" strokeWidth={1.5} dot={false} activeDot={{ r: 3 }} />
            <Line type="monotone" dataKey="sma50"  name="SMA 50"  stroke="#3DFFA8" strokeWidth={1.5} strokeDasharray="4 2" dot={false} activeDot={false} connectNulls />
            <Line type="monotone" dataKey="sma200" name="SMA 200" stroke="#45E8E8" strokeWidth={1.5} strokeDasharray="4 2" dot={false} activeDot={false} connectNulls />
          </ComposedChart>
        </ResponsiveContainer>
      )}

      {!loading && !data && (
        <div className="h-56 flex items-center justify-center text-sm" style={{ color: 'var(--bio-dim)' }}>Chart unavailable</div>
      )}
    </div>
  )
}
