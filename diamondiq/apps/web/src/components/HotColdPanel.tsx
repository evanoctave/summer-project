import { PlayerAnalysis, PerformanceStatus, HittingMetrics, PitchingMetrics } from '../lib/types';
import { fmtPct } from '../lib/formatters';

interface Props {
  analysis: PlayerAnalysis;
}

const STATUS_STYLES: Record<PerformanceStatus, { bg: string; text: string; ring: string; label: string }> = {
  'Hot':      { bg: 'bg-red-500/10',    text: 'text-red-400',    ring: 'ring-red-500/40',    label: 'HOT' },
  'Warm':     { bg: 'bg-orange-500/10', text: 'text-orange-400', ring: 'ring-orange-500/40', label: 'WARM' },
  'Neutral':  { bg: 'bg-gray-500/10',   text: 'text-gray-400',   ring: 'ring-gray-500/40',   label: 'NEUTRAL' },
  'Cold':     { bg: 'bg-blue-500/10',   text: 'text-blue-400',   ring: 'ring-blue-500/40',   label: 'COLD' },
  'Ice Cold': { bg: 'bg-indigo-500/10', text: 'text-indigo-400', ring: 'ring-indigo-500/40', label: 'ICE COLD' },
};

function ScoreRing({ score, status }: { score: number; status: PerformanceStatus }) {
  const style = STATUS_STYLES[status];
  const circumference = 2 * Math.PI * 28;
  const offset = circumference - (score / 100) * circumference;

  return (
    <div className={`relative w-20 h-20 rounded-full ring-2 ${style.ring} flex items-center justify-center ${style.bg}`}>
      <svg className="absolute inset-0 w-full h-full -rotate-90" viewBox="0 0 64 64">
        <circle cx="32" cy="32" r="28" fill="none" stroke="#30363d" strokeWidth="3" />
        <circle
          cx="32" cy="32" r="28" fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className={style.text}
        />
      </svg>
      <span className={`text-xl font-bold font-mono z-10 ${style.text}`}>{score}</span>
    </div>
  );
}

export default function HotColdPanel({ analysis }: Props) {
  const style = STATUS_STYLES[analysis.status];
  const m = analysis.metrics;

  return (
    <div className="rounded-lg border border-surface-border bg-surface-800 p-5">
      <h3 className="text-sm font-semibold text-gray-300 uppercase tracking-wider mb-4">
        Hot / Cold Score
      </h3>

      <div className="flex items-center gap-5 mb-5">
        <ScoreRing score={analysis.hotColdScore} status={analysis.status} />
        <div>
          <span className={`text-xs font-bold tracking-widest px-2 py-1 rounded ${style.bg} ${style.text}`}>
            {style.label}
          </span>
          <p className="text-sm text-gray-400 mt-2 max-w-xs leading-relaxed">{analysis.summary}</p>
        </div>
      </div>

      {/* Key metrics */}
      <div className="grid grid-cols-2 gap-3 mb-5 p-3 rounded-lg bg-surface-700">
        {analysis.group === 'hitting' ? (
          <>
            <MetricRow label="Recent AVG" value={(m as HittingMetrics).recentAvg.toFixed(3).replace(/^0/, '')} />
            <MetricRow label="Recent OPS" value={(m as HittingMetrics).recentOps.toFixed(3).replace(/^0/, '')} />
            <MetricRow label="HR (sample)" value={String((m as HittingMetrics).homeRuns)} />
            <MetricRow label="RBI (sample)" value={String((m as HittingMetrics).rbi)} />
            <MetricRow label="K Rate" value={fmtPct((m as HittingMetrics).strikeoutRateEstimate)} />
            <MetricRow label="BB Rate" value={fmtPct((m as HittingMetrics).walkRateEstimate)} />
          </>
        ) : (
          <>
            <MetricRow label="Recent ERA" value={(m as PitchingMetrics).recentEra.toFixed(2)} />
            <MetricRow label="Recent WHIP" value={(m as PitchingMetrics).recentWhip.toFixed(2)} />
            <MetricRow label="K (sample)" value={String((m as PitchingMetrics).strikeOuts)} />
            <MetricRow label="BB (sample)" value={String((m as PitchingMetrics).baseOnBalls)} />
            <MetricRow label="IP (sample)" value={(m as PitchingMetrics).inningsPitched.toFixed(1)} />
            <MetricRow label="ER (sample)" value={String((m as PitchingMetrics).earnedRuns)} />
          </>
        )}
      </div>

      {analysis.strengths.length > 0 && (
        <div className="mb-3">
          <p className="text-xs font-semibold text-accent-green uppercase tracking-wider mb-2">Strengths</p>
          <ul className="space-y-1">
            {analysis.strengths.map((s, i) => (
              <li key={i} className="text-xs text-gray-400 flex gap-2">
                <span className="text-accent-green mt-0.5">+</span>
                <span>{s}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {analysis.concerns.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-accent-orange uppercase tracking-wider mb-2">Concerns</p>
          <ul className="space-y-1">
            {analysis.concerns.map((c, i) => (
              <li key={i} className="text-xs text-gray-400 flex gap-2">
                <span className="text-accent-orange mt-0.5">–</span>
                <span>{c}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function MetricRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between items-center">
      <span className="text-xs text-gray-500">{label}</span>
      <span className="text-xs font-mono font-medium text-gray-300">{value}</span>
    </div>
  );
}
