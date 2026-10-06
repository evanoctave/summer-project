import { useState } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts';
import type { ChartDataPoint, StatGroup } from '../lib/types';
import Segmented from './Segmented';

interface Props {
  data: ChartDataPoint[];
  group: StatGroup;
  /** Team signature color — ties the chart to the player's banner. */
  accent?: string;
}

type Metric = { key: string; label: string; kind: 'bar' | 'area' };

const HITTER_METRICS: Metric[] = [
  { key: 'rollingScore', label: 'Form', kind: 'area' },
  { key: 'hits',         label: 'Hits', kind: 'bar' },
  { key: 'totalBases',   label: 'TB',   kind: 'bar' },
  { key: 'homeRuns',     label: 'HR',   kind: 'bar' },
  { key: 'rbi',          label: 'RBI',  kind: 'bar' },
];

const PITCHER_METRICS: Metric[] = [
  { key: 'rollingScore',   label: 'Form', kind: 'area' },
  { key: 'strikeOuts',     label: 'K',    kind: 'bar' },
  { key: 'earnedRuns',     label: 'ER',   kind: 'bar' },
  { key: 'inningsPitched', label: 'IP',   kind: 'bar' },
  { key: 'baseOnBalls',    label: 'BB',   kind: 'bar' },
];

const AXIS_FONT = 'Barlow, sans-serif';

function TooltipBox({ active, payload, label, metric }: { active?: boolean; payload?: Array<{ value: number; payload: ChartDataPoint }>; label?: string; metric: Metric }) {
  if (!active || !payload || payload.length === 0) return null;
  const p = payload[0].payload;
  return (
    <div className="rounded-xl border border-border bg-white shadow-dropdown px-3.5 py-2.5 text-xs animate-scale-in">
      <p className="font-semibold text-ink">{label}{p.opponent ? ` · ${p.opponent}` : ''}</p>
      <p className="text-ink-secondary mt-0.5">
        {metric.label}: <span className="font-mono font-bold text-ink">{payload[0].value}</span>
      </p>
    </div>
  );
}

export default function TrendChart({ data, group, accent = '#005C3A' }: Props) {
  const metrics = group === 'hitting' ? HITTER_METRICS : PITCHER_METRICS;
  const [active, setActive] = useState(metrics[0].key);
  const current = metrics.find((m) => m.key === active) ?? metrics[0];

  if (!data || data.length === 0) {
    return (
      <div className="card p-6 h-64 flex flex-col">
        <h3 className="eyebrow mb-4">Performance Trend</h3>
        <div className="flex-1 flex items-center justify-center">
          <p className="text-sm text-ink-muted">No game sample for this season yet</p>
        </div>
      </div>
    );
  }

  const isForm = current.key === 'rollingScore';

  return (
    <div className="card p-6 h-full flex flex-col">
      <div className="flex items-center justify-between gap-3 mb-5 flex-wrap">
        <div>
          <h3 className="eyebrow">Performance Trend</h3>
          <p className="text-2xs text-ink-muted mt-1">
            {isForm ? 'Rolling 5-game form score' : `${current.label} per game`} · last {data.length}
          </p>
        </div>
        <Segmented
          options={metrics.map((m) => ({ value: m.key, label: m.label }))}
          value={active}
          onChange={setActive}
          accent={accent}
          ariaLabel="Chart metric"
        />
      </div>

      <div className="flex-1 min-h-[220px]">
        <ResponsiveContainer width="100%" height={230}>
          <ComposedChart data={data} margin={{ top: 6, right: 6, bottom: 0, left: -22 }} key={active}>
            <defs>
              <linearGradient id={`fill-${active}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={accent} stopOpacity={0.28} />
                <stop offset="100%" stopColor={accent} stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="2 4" stroke="#DCE0D8" vertical={false} />
            <XAxis
              dataKey="date"
              tick={{ fill: '#626A72', fontSize: 11, fontFamily: AXIS_FONT }}
              axisLine={false}
              tickLine={false}
              dy={4}
              interval="preserveStartEnd"
              minTickGap={18}
            />
            <YAxis
              tick={{ fill: '#626A72', fontSize: 11, fontFamily: AXIS_FONT }}
              axisLine={false}
              tickLine={false}
              allowDecimals={current.key === 'inningsPitched'}
              width={44}
              domain={isForm ? [0, 100] : [0, 'auto']}
            />
            <Tooltip
              cursor={isForm ? { stroke: '#BEC4B9', strokeWidth: 1 } : { fill: 'rgba(0,0,0,0.04)' }}
              content={<TooltipBox metric={current} />}
            />
            {isForm && <ReferenceLine y={50} stroke="#A3B3A1" strokeDasharray="3 3" label={{ value: 'avg', position: 'insideTopRight', fill: '#626A72', fontSize: 10 }} />}
            {isForm ? (
              <>
                <Area
                  type="monotone"
                  dataKey="rollingScore"
                  stroke="none"
                  fill={`url(#fill-${active})`}
                  isAnimationActive
                  animationDuration={900}
                  animationEasing="ease-out"
                />
                <Line
                  type="monotone"
                  dataKey="rollingScore"
                  stroke={accent}
                  strokeWidth={2.5}
                  dot={false}
                  activeDot={{ r: 4, fill: accent, stroke: '#fff', strokeWidth: 2 }}
                  isAnimationActive
                  animationDuration={900}
                  animationEasing="ease-out"
                />
              </>
            ) : (
              <Bar
                dataKey={current.key}
                fill={accent}
                radius={[4, 4, 0, 0]}
                maxBarSize={28}
                isAnimationActive
                animationDuration={700}
                animationEasing="ease-out"
              />
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
