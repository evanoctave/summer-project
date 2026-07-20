import { PlayerAnalysis, PerformanceStatus, HittingMetrics, PitchingMetrics } from '../lib/types';
import { fmtPct } from '../lib/formatters';
import { CheckCircle2, AlertCircle } from 'lucide-react';

interface Props {
  analysis: PlayerAnalysis;
}

const STATUS_BADGE: Record<PerformanceStatus, string> = {
  'Hot':      'bg-hot-bg text-hot-text',
  'Warm':     'bg-warm-bg text-warm-text',
  'Neutral':  'bg-canvas text-ink-secondary',
  'Cold':     'bg-cold-bg text-cold-text',
  'Ice Cold': 'bg-icecold-bg text-icecold-text',
};

export default function HotColdPanel({ analysis }: Props) {
  const m = analysis.metrics;

  return (
    <div className="card p-6 flex flex-col gap-5 h-full">
      <div className="flex items-center justify-between">
        <h3 className="eyebrow">Recent Form · Last 15</h3>
        <span className={`text-2xs font-bold uppercase tracking-widest px-2.5 py-1 rounded-full ${STATUS_BADGE[analysis.status]}`}>
          {analysis.status}
        </span>
      </div>

      <p className="text-sm text-ink-secondary leading-relaxed">{analysis.summary}</p>

      {/* Metrics grid */}
      <div className="grid grid-cols-3 gap-y-3 gap-x-2 p-4 rounded-2xl bg-canvas border border-border">
        {analysis.group === 'hitting' ? (
          <>
            <Metric label="Recent AVG" value={(m as HittingMetrics).recentAvg.toFixed(3).replace(/^0/, '')} />
            <Metric label="Recent OPS" value={(m as HittingMetrics).recentOps.toFixed(3).replace(/^0/, '')} />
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
            <Metric label="ER" value={String((m as PitchingMetrics).earnedRuns)} />
          </>
        )}
      </div>

      {/* Strengths */}
      {analysis.strengths.length > 0 && (
        <div>
          <p className="eyebrow mb-2.5">Strengths</p>
          <ul className="space-y-1.5">
            {analysis.strengths.map((s, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-ink-secondary">
                <CheckCircle2 size={14} className="text-hot-DEFAULT flex-shrink-0 mt-0.5" strokeWidth={2} />
                {s}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Concerns */}
      {analysis.concerns.length > 0 && (
        <div>
          <p className="eyebrow mb-2.5">Watch</p>
          <ul className="space-y-1.5">
            {analysis.concerns.map((c, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-ink-secondary">
                <AlertCircle size={14} className="text-warm-DEFAULT flex-shrink-0 mt-0.5" strokeWidth={2} />
                {c}
              </li>
            ))}
          </ul>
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
