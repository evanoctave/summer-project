import { useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { ChartDataPoint, StatGroup } from '../lib/types';

interface Props {
  data: ChartDataPoint[];
  group: StatGroup;
  /** Team signature color — ties the chart to the player's banner. */
  accent?: string;
}

const HITTER_METRICS = [
  { key: 'hits',     label: 'Hits' },
  { key: 'homeRuns', label: 'HR' },
  { key: 'rbi',      label: 'RBI' },
];

const PITCHER_METRICS = [
  { key: 'strikeOuts',     label: 'K' },
  { key: 'earnedRuns',     label: 'ER' },
  { key: 'inningsPitched', label: 'IP' },
];

const AXIS_FONT = 'Barlow, sans-serif';

export default function TrendChart({ data, group, accent = '#005C3A' }: Props) {
  const metrics = group === 'hitting' ? HITTER_METRICS : PITCHER_METRICS;
  const [active, setActive] = useState(metrics[0].key);
  const current = metrics.find((m) => m.key === active) ?? metrics[0];

  if (!data || data.length === 0) {
    return (
      <div className="card p-6 h-64 flex flex-col">
        <h3 className="eyebrow mb-4">Performance Trend</h3>
        <div className="flex-1 flex items-center justify-center">
          <p className="text-sm text-ink-muted">No chart data available</p>
        </div>
      </div>
    );
  }

  return (
    <div className="card p-6 h-full">
      <div className="flex items-center justify-between mb-5">
        <h3 className="eyebrow">Performance Trend</h3>
        <div className="flex rounded-xl overflow-hidden border border-border text-xs">
          {metrics.map((m) => (
            <button
              key={m.key}
              onClick={() => setActive(m.key)}
              className={`px-3 py-1.5 font-semibold transition-colors duration-150 ${
                active === m.key ? 'text-white' : 'bg-white text-ink-muted hover:bg-canvas'
              }`}
              style={active === m.key ? { backgroundColor: accent } : undefined}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      <ResponsiveContainer width="100%" height={220}>
        <AreaChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: -24 }}>
          <CartesianGrid strokeDasharray="2 4" stroke="#E4E7E1" vertical={false} />
          <XAxis
            dataKey="date"
            tick={{ fill: '#8A929A', fontSize: 11, fontFamily: AXIS_FONT }}
            axisLine={false}
            tickLine={false}
            dy={4}
            interval="preserveStartEnd"
            minTickGap={18}
          />
          <YAxis
            tick={{ fill: '#8A929A', fontSize: 11, fontFamily: AXIS_FONT }}
            axisLine={false}
            tickLine={false}
            allowDecimals={false}
            width={44}
          />
          <Tooltip
            cursor={{ stroke: '#CDD1CA', strokeWidth: 1 }}
            contentStyle={{
              background: '#FFFFFF',
              border: '1px solid #E4E7E1',
              borderRadius: '14px',
              fontSize: '12px',
              color: '#101418',
              fontFamily: AXIS_FONT,
              boxShadow: '0 8px 32px rgba(16,20,24,0.12)',
              padding: '10px 14px',
            }}
            labelStyle={{ color: '#5F666D', fontWeight: 600 }}
          />
          <Area
            type="monotone"
            dataKey={active}
            name={current.label}
            stroke={accent}
            strokeWidth={2.5}
            fill={accent}
            fillOpacity={0.08}
            dot={false}
            activeDot={{ r: 4, fill: accent, stroke: '#fff', strokeWidth: 2 }}
            isAnimationActive
            animationDuration={700}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
