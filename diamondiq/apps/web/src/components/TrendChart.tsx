import { useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { ChartDataPoint, StatGroup } from '../lib/types';

interface Props {
  data: ChartDataPoint[];
  group: StatGroup;
}

const HITTER_METRICS = [
  { key: 'hits',     label: 'Hits',  color: '#005C3A' },
  { key: 'homeRuns', label: 'HR',    color: '#B42318' },
  { key: 'rbi',      label: 'RBI',   color: '#B7791F' },
];

const PITCHER_METRICS = [
  { key: 'strikeOuts',    label: 'K',   color: '#005C3A' },
  { key: 'earnedRuns',    label: 'ER',  color: '#B42318' },
  { key: 'inningsPitched',label: 'IP',  color: '#B7791F' },
];

export default function TrendChart({ data, group }: Props) {
  const metrics = group === 'hitting' ? HITTER_METRICS : PITCHER_METRICS;
  const [active, setActive] = useState(metrics[0].key);
  const current = metrics.find((m) => m.key === active) ?? metrics[0];

  if (!data || data.length === 0) {
    return (
      <div className="card p-6 h-64 flex flex-col">
        <h3 className="text-sm font-semibold text-ink mb-4">Performance Trend</h3>
        <div className="flex-1 flex items-center justify-center">
          <p className="text-sm text-ink-muted">No chart data available</p>
        </div>
      </div>
    );
  }

  return (
    <div className="card p-6">
      <div className="flex items-center justify-between mb-5">
        <h3 className="text-sm font-semibold text-ink">Performance Trend</h3>
        <div className="flex rounded-xl overflow-hidden border border-border text-xs">
          {metrics.map((m) => (
            <button
              key={m.key}
              onClick={() => setActive(m.key)}
              className={`px-3 py-1.5 font-semibold transition-colors duration-150 ${
                active === m.key
                  ? 'bg-accent text-white'
                  : 'bg-white text-ink-muted hover:bg-canvas'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      <ResponsiveContainer width="100%" height={200}>
        <LineChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: -24 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E4E7E1" vertical={false} />
          <XAxis
            dataKey="date"
            tick={{ fill: '#8A929A', fontSize: 11, fontFamily: 'Inter' }}
            axisLine={false}
            tickLine={false}
            dy={4}
          />
          <YAxis
            tick={{ fill: '#8A929A', fontSize: 11, fontFamily: 'Inter' }}
            axisLine={false}
            tickLine={false}
            allowDecimals={false}
          />
          <Tooltip
            contentStyle={{
              background: '#FFFFFF',
              border: '1px solid #E4E7E1',
              borderRadius: '14px',
              fontSize: '12px',
              color: '#101418',
              fontFamily: 'Inter',
              boxShadow: '0 8px 32px rgba(16,20,24,0.12)',
              padding: '10px 14px',
            }}
            labelStyle={{ color: '#5F666D', fontWeight: 500 }}
          />
          <Line
            type="monotone"
            dataKey={active}
            name={current.label}
            stroke={current.color}
            strokeWidth={2.5}
            dot={false}
            activeDot={{ r: 4, fill: current.color, strokeWidth: 0 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
