import { useEffect, useState } from 'react'
import {
  ResponsiveContainer, ComposedChart, Line, XAxis, YAxis,
  CartesianGrid, Tooltip, Legend,
} from 'recharts'
import { getChart } from '../api'

const PERIODS = ['1mo', '3mo', '6mo', '1y', '2y']

const CustomTooltip = ({ active, payload, label, currSymbol }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="pixel-box p-3 text-sm" style={{ background: 'var(--px-surface)' }}>
      <p className="mb-1" style={{ color: 'var(--px-muted)' }}>{label}</p>
      {payload.map(p => p.value != null && (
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
        date: d, close: res.close[i], sma50: res.sma50[i], sma200: res.sma200[i],
      }))))
      .catch(() => setData(null))
      .finally(() => setLoading(false))
  }, [ticker, period])

  const tickInterval = { '1mo': 4, '3mo': 8, '6mo': 15, '1y': 30, '2y': 60 }[period] ?? 15

  return (
    <div className="pixel-box p-4 md:p-5" style={{ background: 'var(--px-surface)' }}>
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-head text-sm" style={{ color: 'var(--px-text)' }}>PRICE CHART</h3>
        <div className="flex gap-1">
          {PERIODS.map(p => (
            <button key={p} onClick={() => setPeriod(p)}
              className="font-mono text-xs px-2 py-1 transition-none cursor-pointer"
              style={period === p
                ? { background: 'var(--px-blue)', color: 'var(--px-bg)', border: '2px solid var(--px-cyan)' }
                : { background: 'var(--px-raised)', color: 'var(--px-muted)', border: '2px solid var(--px-border)' }}>
              {p}
            </button>
          ))}
        </div>
      </div>

      {loading && (
        <div className="h-56 flex items-center justify-center font-head text-sm cursor-blink" style={{ color: 'var(--px-dim)' }}>LOADING</div>
      )}

      {!loading && data && (
        <ResponsiveContainer width="100%" height={240}>
          <ComposedChart data={data} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid strokeDasharray="2 4" stroke="rgba(86,108,134,0.3)" />
            <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#94B0C2', fontFamily: 'IBM Plex Mono' }} tickLine={false} axisLine={{ stroke: '#566C86' }}
              interval={tickInterval} tickFormatter={d => { const [, m, day] = d.split('-'); return `${m}/${day}` }} />
            <YAxis tick={{ fontSize: 11, fill: '#94B0C2', fontFamily: 'IBM Plex Mono' }} tickLine={false} axisLine={{ stroke: '#566C86' }} width={55}
              tickFormatter={v => `${currSymbol}${v.toFixed(0)}`} domain={['auto', 'auto']} />
            <Tooltip content={<CustomTooltip currSymbol={currSymbol} />} />
            <Legend wrapperStyle={{ fontSize: 12, color: '#94B0C2', paddingTop: 8, fontFamily: 'IBM Plex Mono' }} iconType="square" />
            <Line type="linear" dataKey="close"  name="Price"   stroke="#F4F4F4" strokeWidth={2} dot={false} activeDot={{ r: 3 }} />
            <Line type="linear" dataKey="sma50"  name="SMA 50"  stroke="#41A6F6" strokeWidth={2} strokeDasharray="3 3" dot={false} activeDot={false} connectNulls />
            <Line type="linear" dataKey="sma200" name="SMA 200" stroke="#FFCD75" strokeWidth={2} strokeDasharray="3 3" dot={false} activeDot={false} connectNulls />
          </ComposedChart>
        </ResponsiveContainer>
      )}

      {!loading && !data && (
        <div className="h-56 flex items-center justify-center font-head text-sm" style={{ color: 'var(--px-dim)' }}>NO DATA</div>
      )}
    </div>
  )
}
