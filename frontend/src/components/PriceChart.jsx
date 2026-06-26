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
    <div style={{ background: '#130028', border: '1px solid rgba(185,103,255,0.4)', borderRadius: 8 }}
         className="p-3 text-xs shadow-xl">
      <p className="mb-1" style={{ color: 'rgba(185,103,255,0.5)' }}>{label}</p>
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
      .then(res => {
        const combined = res.dates.map((d, i) => ({
          date: d, close: res.close[i], sma50: res.sma50[i], sma200: res.sma200[i],
        }))
        setData(combined)
      })
      .catch(() => setData(null))
      .finally(() => setLoading(false))
  }, [ticker, period])

  const tickInterval = { '1mo': 4, '3mo': 8, '6mo': 15, '1y': 30, '2y': 60 }[period] ?? 15

  return (
    <div className="rounded-2xl p-4 md:p-5 backdrop-blur-sm"
         style={{ background: 'rgba(19,0,40,0.75)', border: '1px solid rgba(185,103,255,0.2)' }}>
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-pixel text-[9px] uppercase tracking-widest"
            style={{ color: 'rgba(185,103,255,0.6)' }}>Price Chart</h3>
        <div className="flex gap-1">
          {PERIODS.map(p => (
            <button key={p} onClick={() => setPeriod(p)}
              className="text-xs px-2 py-0.5 rounded transition-colors cursor-pointer"
              style={period === p
                ? { background: 'rgba(255,113,206,0.15)', color: '#FF71CE', border: '1px solid rgba(255,113,206,0.4)' }
                : { color: 'rgba(185,103,255,0.45)', background: 'rgba(185,103,255,0.06)', border: '1px solid rgba(185,103,255,0.15)' }}>
              {p}
            </button>
          ))}
        </div>
      </div>

      {loading && (
        <div className="h-56 flex items-center justify-center text-sm"
             style={{ color: 'rgba(185,103,255,0.4)' }}>
          Loading chart…
        </div>
      )}

      {!loading && data && (
        <ResponsiveContainer width="100%" height={240}>
          <ComposedChart data={data} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(185,103,255,0.1)" />
            <XAxis
              dataKey="date"
              tick={{ fontSize: 10, fill: 'rgba(185,103,255,0.35)' }}
              tickLine={false}
              axisLine={false}
              interval={tickInterval}
              tickFormatter={d => { const [, m, day] = d.split('-'); return `${m}/${day}` }}
            />
            <YAxis
              tick={{ fontSize: 10, fill: 'rgba(185,103,255,0.35)' }}
              tickLine={false}
              axisLine={false}
              width={55}
              tickFormatter={v => `${currSymbol}${v.toFixed(0)}`}
              domain={['auto', 'auto']}
            />
            <Tooltip content={<CustomTooltip currSymbol={currSymbol} />} />
            <Legend wrapperStyle={{ fontSize: 11, color: 'rgba(185,103,255,0.5)', paddingTop: 8 }} iconType="line" />
            <Line type="monotone" dataKey="close"  name="Price"   stroke="#e8d5ff" strokeWidth={1.5} dot={false} activeDot={{ r: 3 }} />
            <Line type="monotone" dataKey="sma50"  name="SMA 50"  stroke="#01CDFE" strokeWidth={1.5} strokeDasharray="4 2" dot={false} activeDot={false} connectNulls />
            <Line type="monotone" dataKey="sma200" name="SMA 200" stroke="#FF71CE" strokeWidth={1.5} strokeDasharray="4 2" dot={false} activeDot={false} connectNulls />
          </ComposedChart>
        </ResponsiveContainer>
      )}

      {!loading && !data && (
        <div className="h-56 flex items-center justify-center text-sm"
             style={{ color: 'rgba(185,103,255,0.3)' }}>
          Chart unavailable
        </div>
      )}
    </div>
  )
}
