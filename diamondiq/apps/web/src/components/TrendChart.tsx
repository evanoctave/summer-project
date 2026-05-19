import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { ChartDataPoint, StatGroup } from '../lib/types';

interface Props {
  data: ChartDataPoint[];
  group: StatGroup;
}

const COLORS = {
  hits: '#58a6ff',
  homeRuns: '#f85149',
  rbi: '#3fb950',
  strikeOuts: '#bc8cff',
  earnedRuns: '#f85149',
  inningsPitched: '#58a6ff',
};

export default function TrendChart({ data, group }: Props) {
  if (!data || data.length === 0) {
    return (
      <div className="rounded-lg border border-surface-border bg-surface-800 p-5 h-64 flex items-center justify-center">
        <p className="text-sm text-gray-500">No chart data available</p>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-surface-border bg-surface-800 p-5">
      <h3 className="text-sm font-semibold text-gray-300 mb-4 uppercase tracking-wider">
        {group === 'hitting' ? 'Recent Hitting Trend' : 'Recent Pitching Trend'}
      </h3>
      <ResponsiveContainer width="100%" height={220}>
        <LineChart data={data} margin={{ top: 4, right: 8, bottom: 4, left: -20 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#30363d" />
          <XAxis
            dataKey="date"
            tick={{ fill: '#6e7681', fontSize: 11 }}
            axisLine={{ stroke: '#30363d' }}
            tickLine={false}
          />
          <YAxis
            tick={{ fill: '#6e7681', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            allowDecimals={false}
          />
          <Tooltip
            contentStyle={{
              background: '#1c2333',
              border: '1px solid #30363d',
              borderRadius: '6px',
              fontSize: '12px',
              color: '#e6edf3',
            }}
          />
          <Legend
            wrapperStyle={{ fontSize: '12px', paddingTop: '12px', color: '#8b949e' }}
          />

          {group === 'hitting' ? (
            <>
              <Line type="monotone" dataKey="hits" stroke={COLORS.hits} strokeWidth={2} dot={false} name="Hits" />
              <Line type="monotone" dataKey="homeRuns" stroke={COLORS.homeRuns} strokeWidth={2} dot={false} name="HR" />
              <Line type="monotone" dataKey="rbi" stroke={COLORS.rbi} strokeWidth={2} dot={false} name="RBI" />
            </>
          ) : (
            <>
              <Line type="monotone" dataKey="strikeOuts" stroke={COLORS.strikeOuts} strokeWidth={2} dot={false} name="K" />
              <Line type="monotone" dataKey="earnedRuns" stroke={COLORS.earnedRuns} strokeWidth={2} dot={false} name="ER" />
              <Line type="monotone" dataKey="inningsPitched" stroke={COLORS.inningsPitched} strokeWidth={2} dot={false} name="IP" />
            </>
          )}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
