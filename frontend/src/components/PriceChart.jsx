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
    <div className="bg-slate-800 border border-slate-600 rounded-lg p-3 text-xs shadow-xl">
      <p className="text-slate-400 mb-1">{label}</p>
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
  const [data, setData] = useState(null)
  const [period, setPeriod] = useState('6mo')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!ticker) return
    setLoading(true)
    getChart(ticker, period)
      .then(res => {
        const combined = res.dates.map((d, i) => ({
          date: d,
          close: res.close[i],
          sma50: res.sma50[i],
          sma200: res.sma200[i],
        }))
        setData(combined)
      })
      .catch(() => setData(null))
      .finally(() => setLoading(false))
  }, [ticker, period])

  // Show every N-th tick to avoid clutter
  const tickInterval = { '1mo': 4, '3mo': 8, '6mo': 15, '1y': 30, '2y': 60 }[period] ?? 15

  return (
    <div className="bg-slate-800 rounded-xl p-5 border border-slate-700">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-slate-300 uppercase tracking-wider">Price Chart</h3>
        <div className="flex gap-1">
          {PERIODS.map(p => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`text-xs px-2 py-0.5 rounded transition-colors
                ${period === p
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-400 hover:text-white bg-slate-700 hover:bg-slate-600'}`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {loading && (
        <div className="h-56 flex items-center justify-center text-slate-500 text-sm">
          Loading chart…
        </div>
      )}

      {!loading && data && (
        <ResponsiveContainer width="100%" height={240}>
          <ComposedChart data={data} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
            <XAxis
              dataKey="date"
              tick={{ fontSize: 10, fill: '#64748b' }}
              tickLine={false}
              axisLine={false}
              interval={tickInterval}
              tickFormatter={d => {
                const [, m, day] = d.split('-')
                return `${m}/${day}`
              }}
            />
            <YAxis
              tick={{ fontSize: 10, fill: '#64748b' }}
              tickLine={false}
              axisLine={false}
              width={55}
              tickFormatter={v => `${currSymbol}${v.toFixed(0)}`}
              domain={['auto', 'auto']}
            />
            <Tooltip content={<CustomTooltip currSymbol={currSymbol} />} />
            <Legend
              wrapperStyle={{ fontSize: 11, color: '#94a3b8', paddingTop: 8 }}
              iconType="line"
            />
            <Line
              type="monotone"
              dataKey="close"
              name="Price"
              stroke="#e2e8f0"
              strokeWidth={1.5}
              dot={false}
              activeDot={{ r: 3 }}
            />
            <Line
              type="monotone"
              dataKey="sma50"
              name="SMA 50"
              stroke="#3b82f6"
              strokeWidth={1.5}
              strokeDasharray="4 2"
              dot={false}
              activeDot={false}
              connectNulls
            />
            <Line
              type="monotone"
              dataKey="sma200"
              name="SMA 200"
              stroke="#f97316"
              strokeWidth={1.5}
              strokeDasharray="4 2"
              dot={false}
              activeDot={false}
              connectNulls
            />
          </ComposedChart>
        </ResponsiveContainer>
      )}

      {!loading && !data && (
        <div className="h-56 flex items-center justify-center text-slate-500 text-sm">
          Chart unavailable
        </div>
      )}
    </div>
  )
}
