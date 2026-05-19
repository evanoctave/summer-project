import { PlayerAnalysis, PerformanceStatus, HittingMetrics, PitchingMetrics } from '../lib/types';
import { fmtPct } from '../lib/formatters';
import { CheckCircle2, AlertCircle } from 'lucide-react';

interface Props {
  analysis: PlayerAnalysis;
}

type StatusConfig = {
  badge: string;
  score: string;
  ring: string;
  track: string;
  label: string;
};

const STATUS_CONFIG: Record<PerformanceStatus, StatusConfig> = {
  'Hot':      { badge: 'bg-hot-bg text-hot-text',     score: 'text-hot-DEFAULT',     ring: 'text-hot-DEFAULT',     track: '#E8F5EF', label: 'Hot' },
  'Warm':     { badge: 'bg-warm-bg text-warm-text',   score: 'text-warm-DEFAULT',    ring: 'text-warm-DEFAULT',    track: '#FEF9E7', label: 'Warm' },
  'Neutral':  { badge: 'bg-canvas text-ink-secondary',score: 'text-ink-secondary',   ring: 'text-ink-muted',       track: '#F4F4F4', label: 'Neutral' },
  'Cold':     { badge: 'bg-cold-bg text-cold-text',   score: 'text-cold-DEFAULT',    ring: 'text-cold-DEFAULT',    track: '#FEF2F2', label: 'Cold' },
  'Ice Cold': { badge: 'bg-icecold-bg text-icecold-text', score: 'text-icecold-DEFAULT', ring: 'text-icecold-DEFAULT', track: '#F5F3FF', label: 'Ice Cold' },
};

function ScoreArc({ score, cfg }: { score: number; cfg: StatusConfig }) {
  const r = 34;
  const circ = 2 * Math.PI * r;
  const offset = circ - (score / 100) * circ;
  return (
    <svg width="88" height="88" viewBox="0 0 88 88" aria-hidden>
      <circle cx="44" cy="44" r={r} fill="none" stroke={cfg.track} strokeWidth="6" />
      <circle
        cx="44" cy="44" r={r} fill="none"
        stroke="currentColor"
        strokeWidth="6"
        strokeDasharray={circ}
        strokeDashoffset={offset}
        strokeLinecap="round"
        transform="rotate(-90 44 44)"
        className={cfg.ring}
      />
      <text x="44" y="49" textAnchor="middle" className={`font-bold text-[18px] ${cfg.score}`}
        style={{ fontFamily: 'Inter, system-ui, sans-serif', fontWeight: 700 }}>
        {score}
      </text>
    </svg>
  );
}

export default function HotColdPanel({ analysis }: Props) {
  const cfg = STATUS_CONFIG[analysis.status];
  const m = analysis.metrics;

  return (
    <div className="card p-6 flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-ink">Recent Form</h3>
        <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${cfg.badge}`}>
          {cfg.label}
        </span>
      </div>

      {/* Score + summary */}
      <div className="flex items-center gap-5">
        <ScoreArc score={analysis.hotColdScore} cfg={cfg} />
        <p className="text-sm text-ink-secondary leading-relaxed flex-1">{analysis.summary}</p>
      </div>

      {/* Metrics grid */}
      <div className="grid grid-cols-3 gap-2 p-4 rounded-2xl bg-canvas border border-border">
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
          <p className="text-2xs uppercase tracking-widest text-ink-muted font-medium mb-2.5">Strengths</p>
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
          <p className="text-2xs uppercase tracking-widest text-ink-muted font-medium mb-2.5">Watch</p>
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
      <p className="text-base font-bold font-mono text-ink tracking-tight mt-0.5">{value}</p>
    </div>
  );
}
