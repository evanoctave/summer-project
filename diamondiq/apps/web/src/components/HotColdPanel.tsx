import { useState } from 'react';
import { CheckCircle2, AlertCircle, Info } from 'lucide-react';
import type { PlayerAnalysis, ScoreComponent, HittingMetrics, PitchingMetrics } from '../lib/types';
import { fmtRate, fmtSigned, fmtPct } from '../lib/formatters';
import StatusBadge from './StatusBadge';
import Stagger from './motion/Stagger';

interface Props {
  analysis: PlayerAnalysis;
  /** Team dark color — tints the positive bars so the panel belongs to the page. */
  accent?: string;
}

/** One component of the score: a label, the value vs league average, and a
 *  bar that fills left (penalty) or right (bonus) from a centre line. */
function ComponentBar({ c, index, accent }: { c: ScoreComponent; index: number; accent: string }) {
  const pct = Math.min(1, Math.abs(c.contribution) / c.max);
  const positive = c.contribution > 0;
  const neutral = Math.abs(c.contribution) < 0.05;
  const color = neutral ? '#A3B3A1' : positive ? accent : '#B42318';

  return (
    <div className="grid grid-cols-[72px_1fr_52px] sm:grid-cols-[88px_1fr_60px] items-center gap-3" title={`${c.label}: ${c.display} vs league ${c.averageDisplay}`}>
      <div className="min-w-0">
        <p className="text-2xs uppercase tracking-widest text-ink-muted leading-tight">{c.label}</p>
        <p className="font-display text-lg font-bold text-ink leading-none mt-0.5 tabular-nums">{c.display}</p>
      </div>

      <div className="relative h-2.5 rounded-full bg-canvas-raised overflow-hidden">
        {/* centre line = league average */}
        <span className="absolute left-1/2 top-0 bottom-0 w-px bg-border-strong" aria-hidden />
        <span
          className={`absolute top-0 bottom-0 rounded-full bar-fill ${positive ? '' : 'bar-fill-right'}`}
          style={{
            left: positive ? '50%' : `${50 - pct * 50}%`,
            width: `${pct * 50}%`,
            backgroundColor: color,
            ['--bar-delay' as string]: `${140 + index * 70}ms`,
          }}
        />
      </div>

      <p className={`text-right font-mono text-sm font-bold tabular-nums ${neutral ? 'text-ink-muted' : positive ? 'text-hot-text' : 'text-cold-text'}`}>
        {fmtSigned(c.contribution, 1)}
      </p>
    </div>
  );
}

export default function HotColdPanel({ analysis, accent = '#0B6B45' }: Props) {
  const [showHow, setShowHow] = useState(false);
  const m = analysis.metrics;
  const sum = analysis.components.reduce((s, c) => s + c.contribution, 0);
  const d = analysis.seasonDelta;
  const deltaGood = d ? (d.direction === 'higher' ? d.delta >= 0 : d.delta <= 0) : true;
  const deltaFmt = d
    ? d.label === 'OPS'
      ? `${d.delta >= 0 ? '+' : '−'}${fmtRate(Math.abs(d.delta))}`
      : `${d.delta >= 0 ? '+' : '−'}${Math.abs(d.delta).toFixed(2)}`
    : '';

  return (
    <div className="card p-6 flex flex-col gap-5 h-full">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h3 className="eyebrow">
          Recent Form · Last {analysis.sampleSize > 0 ? analysis.sampleSize : 'season'}
        </h3>
        <StatusBadge status={analysis.status} trend={analysis.trend.direction} />
      </div>

      <p className="text-sm text-ink-secondary leading-relaxed">{analysis.summary}</p>

      {/* Score breakdown */}
      <div className="rounded-2xl bg-canvas border border-border p-4 sm:p-5">
        <div className="flex items-center justify-between mb-4">
          <p className="text-2xs uppercase tracking-widest text-ink-muted font-semibold">How the score adds up</p>
          <button
            onClick={() => setShowHow((v) => !v)}
            aria-expanded={showHow}
            className="inline-flex items-center gap-1 text-2xs font-semibold text-ink-muted hover:text-accent transition-colors"
          >
            <Info size={12} strokeWidth={2.2} /> Method
          </button>
        </div>

        {showHow && (
          <p className="text-xs text-ink-secondary leading-relaxed mb-4 animate-rise">
            Every player starts at 50. Each metric below is compared with the 2026 league average
            (the centre line): meeting it adds nothing, beating it by a wide margin adds the full
            bonus, missing it by the same margin subtracts the full penalty. Counting stats are
            scaled to a 15-game pace so a 5-game window isn't punished. Relievers are judged on
            scoreless outings instead of start length.
          </p>
        )}

        <Stagger className="flex flex-col gap-3" step={60}>
          {analysis.components.map((c, i) => (
            <ComponentBar key={c.key} c={c} index={i} accent={accent} />
          ))}
        </Stagger>

        <div className="mt-4 pt-3 border-t border-border flex items-center justify-between text-sm">
          <span className="text-ink-muted">50 base {fmtSigned(sum, 1)} adjustments</span>
          <span className="font-display text-2xl font-extrabold text-ink tabular-nums">= {analysis.hotColdScore}</span>
        </div>
      </div>

      {/* Trend + season delta */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-border p-4">
          <p className="text-2xs uppercase tracking-widest text-ink-muted mb-2">Rolling score</p>
          <div className="flex items-end gap-4">
            {([['5', analysis.trend.last5], ['10', analysis.trend.last10], ['15', analysis.trend.last15]] as const).map(([k, v]) => (
              <div key={k}>
                <p className="font-display text-2xl font-bold text-ink leading-none tabular-nums">{v ?? '—'}</p>
                <p className="text-2xs text-ink-muted mt-1">last {k}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-2xl border border-border p-4">
          <p className="text-2xs uppercase tracking-widest text-ink-muted mb-2">vs season {d?.label ?? ''}</p>
          {d ? (
            <>
              <p className={`font-display text-2xl font-bold leading-none tabular-nums ${deltaGood ? 'text-hot-text' : 'text-cold-text'}`}>
                {deltaFmt}
              </p>
              <p className="text-2xs text-ink-muted mt-1">
                {d.label === 'OPS' ? `${fmtRate(d.recent)} recent · ${fmtRate(d.season)} season` : `${d.recent.toFixed(2)} recent · ${d.season.toFixed(2)} season`}
              </p>
            </>
          ) : (
            <p className="text-sm text-ink-muted">No game sample yet</p>
          )}
        </div>
      </div>

      {/* Metrics grid */}
      <div className="grid grid-cols-3 gap-y-3 gap-x-2 p-4 rounded-2xl bg-canvas border border-border">
        {analysis.group === 'hitting' ? (
          <>
            <Metric label="Recent AVG" value={fmtRate((m as HittingMetrics).recentAvg)} />
            <Metric label="Recent OPS" value={fmtRate((m as HittingMetrics).recentOps)} />
            <Metric label="HR" value={String((m as HittingMetrics).homeRuns)} />
            <Metric label="RBI" value={String((m as HittingMetrics).rbi)} />
            <Metric label="K Rate" value={fmtPct((m as HittingMetrics).strikeoutRateEstimate)} />
            <Metric label="BB Rate" value={fmtPct((m as HittingMetrics).walkRateEstimate)} />
          </>
        ) : (
          <>
            <Metric label="Recent ERA" value={(m as PitchingMetrics).recentEra.toFixed(2)} />
            <Metric label="Recent WHIP" value={(m as PitchingMetrics).recentWhip.toFixed(2)} />
            <Metric label="K" value={String((m as PitchingMetrics).strikeOuts)} />
            <Metric label="BB" value={String((m as PitchingMetrics).baseOnBalls)} />
            <Metric label="IP" value={(m as PitchingMetrics).inningsPitched.toFixed(1)} />
            <Metric label={(m as PitchingMetrics).role === 'starter' ? 'IP / Start' : 'Clean %'}
              value={(m as PitchingMetrics).role === 'starter'
                ? (m as PitchingMetrics).ipPerOuting.toFixed(1)
                : (m as PitchingMetrics).cleanOutingRate === null ? '—' : `${Math.round(((m as PitchingMetrics).cleanOutingRate ?? 0) * 100)}%`} />
          </>
        )}
      </div>

      {/* Strengths */}
      {analysis.strengths.length > 0 && (
        <div>
          <p className="eyebrow mb-2.5">Strengths</p>
          <Stagger as="ul" className="space-y-1.5" step={50} base={200}>
            {analysis.strengths.map((s, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-ink-secondary">
                <CheckCircle2 size={14} className="text-hot-DEFAULT flex-shrink-0 mt-0.5" strokeWidth={2} />
                {s}
              </li>
            ))}
          </Stagger>
        </div>
      )}

      {/* Concerns */}
      {analysis.concerns.length > 0 && (
        <div>
          <p className="eyebrow mb-2.5">Watch</p>
          <Stagger as="ul" className="space-y-1.5" step={50} base={300}>
            {analysis.concerns.map((c, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-ink-secondary">
                <AlertCircle size={14} className="text-warm-DEFAULT flex-shrink-0 mt-0.5" strokeWidth={2} />
                {c}
              </li>
            ))}
          </Stagger>
        </div>
      )}
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="text-center">
      <p className="text-2xs uppercase tracking-widest text-ink-muted">{label}</p>
      <p className="font-display text-2xl font-bold text-ink leading-none mt-1 tabular-nums">{value}</p>
    </div>
  );
}
