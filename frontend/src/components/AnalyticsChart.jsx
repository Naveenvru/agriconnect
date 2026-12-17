import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';

const formatChartData = (data, metrics) => {
  return [...data]
    .reverse()
    .map((item) => {
      const label = item._id
        ? `${String(item._id.day).padStart(2, '0')}/${String(item._id.month).padStart(2, '0')}`
        : 'N/A';
      const entry = { date: label };
      metrics.forEach((m) => {
        entry[m.key] = Number(item[m.key] || 0);
      });
      return entry;
    });
};

const AnalyticsChart = ({
  data = [],
  primaryKey,
  primaryLabel,
  secondaryKey,
  secondaryLabel,
  color = '#15803d',
  prefix = '₹',
  type = 'area',
}) => {
  if (!data || data.length === 0) {
    return null;
  }

  const metrics = [{ key: primaryKey, label: primaryLabel }];
  if (secondaryKey) {
    metrics.push({ key: secondaryKey, label: secondaryLabel });
  }

  const chartData = formatChartData(data, metrics);

  const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload || !payload.length) return null;
    return (
      <div className="bg-stone-900 text-stone-50 px-3.5 py-2.5 rounded-xl shadow-xl border border-stone-700 text-xs">
        <p className="font-semibold text-stone-300 mb-1.5">Date: {label}</p>
        {payload.map((entry) => (
          <div key={entry.dataKey} className="flex items-center justify-between gap-4 py-0.5">
            <span className="text-stone-300">{entry.name}:</span>
            <span className="font-bold text-white">
              {entry.dataKey === primaryKey ? prefix : ''}
              {Number(entry.value).toLocaleString()}
              {entry.dataKey !== primaryKey && secondaryKey?.toLowerCase().includes('quantity')
                ? ' kg'
                : ''}
            </span>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="w-full h-64">
      <ResponsiveContainer width="100%" height="100%">
        {type === 'bar' ? (
          <BarChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" vertical={false} />
            <XAxis
              dataKey="date"
              tick={{ fill: '#78716c', fontSize: 12 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: '#78716c', fontSize: 12 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) => `${prefix}${v}`}
            />
            <Tooltip content={<CustomTooltip />} />
            <Bar
              dataKey={primaryKey}
              name={primaryLabel}
              fill={color}
              radius={[6, 6, 0, 0]}
              maxBarSize={44}
            />
          </BarChart>
        ) : (
          <AreaChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id={`grad-${primaryKey}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={color} stopOpacity={0.28} />
                <stop offset="95%" stopColor={color} stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" vertical={false} />
            <XAxis
              dataKey="date"
              tick={{ fill: '#78716c', fontSize: 12 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: '#78716c', fontSize: 12 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) => `${prefix}${v}`}
            />
            <Tooltip content={<CustomTooltip />} />
            <Area
              type="monotone"
              dataKey={primaryKey}
              name={primaryLabel}
              stroke={color}
              strokeWidth={2.5}
              fill={`url(#grad-${primaryKey})`}
              activeDot={{ r: 5, strokeWidth: 0 }}
            />
          </AreaChart>
        )}
      </ResponsiveContainer>
    </div>
  );
};

export default AnalyticsChart;

