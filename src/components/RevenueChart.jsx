import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';

export default function RevenueChart({ data }) {
  return (
    <div className="stats-chart-card">
      <div className="stats-chart-head">
        <h3>Oylik foyda grafigi</h3>
        <span className="muted">Faqat tugatilgan buyurtmalar</span>
      </div>

      <div style={{ width: '100%', height: 220 }}>
        <ResponsiveContainer>
          <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#EADBC8" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fill: '#3D1C02', fontSize: 12 }}
              axisLine={{ stroke: '#EADBC8' }}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: '#7C6A5B', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) => (v >= 1000000 ? `${(v / 1000000).toFixed(1)}M` : `${Math.round(v / 1000)}k`)}
            />
            <Tooltip
              formatter={(value) => [`${Number(value).toLocaleString()} so‘m`, 'Foyda']}
              contentStyle={{
                background: '#FFFFFF',
                border: '1.5px solid #F28C28',
                borderRadius: '12px',
                fontSize: '12px',
              }}
            />
            <Bar
              dataKey="revenue"
              fill="#F28C28"
              radius={[8, 8, 0, 0]}
              maxBarSize={38}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
