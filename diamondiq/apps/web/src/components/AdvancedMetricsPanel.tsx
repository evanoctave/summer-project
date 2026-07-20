import { useState } from 'react';
import type { HittingStats, PitchingStats } from '../lib/types';

interface Props {
  stats: HittingStats | PitchingStats;
  group: 'hitting' | 'pitching';
}

interface MetricDef {
  id: string;
  label: string;
  formula: string;
  summary: string;
  example: string;
}

const HITTING_METRICS: MetricDef[] = [
  {
    id: 'woba',
    label: 'wOBA',
    formula: '(0.69×BB + 0.89×1B + 1.27×2B + 1.62×3B + 2.10×HR) / (AB + BB)',
    summary: 'Weighted on-base average. Assigns a run value to each way of reaching base — more accurate than OBP alone.',
    example: 'e.g. (0.69×50 + 0.89×80 + 1.27×25 + 1.62×3 + 2.10×15) / 400 ≈ .387. League avg ≈ .318, elite ≥ .400.',
  },
  {
    id: 'iso',
    label: 'ISO',
    formula: 'SLG − AVG',
    summary: 'Isolated power. Strips singles out of slugging to measure raw extra-base power.',
    example: 'e.g. .580 (SLG) − .312 (AVG) = .268. League avg ≈ .140, elite ≥ .250.',
  },
  {
    id: 'kPct',
    label: 'K%',
    formula: 'K ÷ (AB + BB)',
    summary: 'Strikeout rate. Share of plate appearances that end in a strikeout. Lower is better for hitters.',
    example: 'e.g. 88 K ÷ (350 AB + 50 BB) = 22.0%. League avg ≈ 22%, excellent ≤ 15%.',
  },
  {
    id: 'bbPct',
    label: 'BB%',
    formula: 'BB ÷ (AB + BB)',
    summary: 'Walk rate. Share of plate appearances that result in a walk — measures plate discipline. Higher is better.',
    example: 'e.g. 50 BB ÷ (350 AB + 50 BB) = 12.5%. League avg ≈ 8%, elite ≥ 12%.',
  },
];

const PITCHING_METRICS: MetricDef[] = [
  {
    id: 'kPct',
    label: 'K%',
    formula: 'K ÷ BF  (BF = IP×3 + H + BB)',
    summary: 'Strikeout rate against batters faced. Better than raw K total because it accounts for workload. Higher is better.',
    example: 'e.g. 200 K ÷ 700 BF = 28.6%. League avg ≈ 22%, elite ≥ 30%.',
  },
  {
    id: 'bbPct',
    label: 'BB%',
    formula: 'BB ÷ BF  (BF = IP×3 + H + BB)',
    summary: 'Walk rate against batters faced. Measures command and control. Lower is better.',
    example: 'e.g. 50 BB ÷ 700 BF = 7.1%. League avg ≈ 8%, excellent ≤ 6%.',
  },
  {
    id: 'fip',
    label: 'FIP',
    formula: '(13×HR + 3×BB − 2×K) ÷ IP + 3.20',
    summary: 'Fielding Independent Pitching. ERA-like number using only outcomes the pitcher controls — HR, BB, K. Lower is better.',
    example: 'e.g. (13×20 + 3×50 − 2×150) ÷ 180 + 3.20 = 3.81. League avg ≈ 4.00, elite ≤ 3.20.',
  },
];

function formatValue(id: string, value: number | null): string {
  if (value === null) return '—';
  if (id === 'kPct' || id === 'bbPct') return `${(value * 100).toFixed(1)}%`;
  if (id === 'fip') return value.toFixed(2);
  return value.toFixed(3).replace(/^0\./, '.');
}

export default function AdvancedMetricsPanel({ stats, group }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedMetric, setSelectedMetric] = useState<string | null>(null);

  const metrics = group === 'hitting' ? HITTING_METRICS : PITCHING_METRICS;
  const adv = stats.advancedMetrics as unknown as Record<string, number | null>;

  function handleCardClick(id: string) {
    setSelectedMetric(prev => (prev === id ? null : id));
  }

  function handleToggle() {
    setIsOpen(o => !o);
    setSelectedMetric(null);
  }

  const selectedDef = metrics.find(m => m.id === selectedMetric) ?? null;

  return (
    <div>
      <button
        onClick={handleToggle}
        aria-expanded={isOpen}
        className="flex items-center gap-1.5 text-sm font-semibold text-ink-secondary hover:text-ink transition-colors mb-3"
      >
        Advanced Metrics
        <span className={`text-xs opacity-60 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}>▾</span>
      </button>

      {isOpen && (
        <div className="card p-5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-3">
            {metrics.map(m => {
              const value = adv[m.id] ?? null;
              const isSelected = selectedMetric === m.id;
              return (
                <button
                  key={m.id}
                  onClick={() => handleCardClick(m.id)}
                  className={`rounded-xl p-3 text-center border transition-colors ${isSelected ? 'border-accent bg-accent-light' : 'border-border bg-canvas hover:border-accent/40'}`}
                >
                  <p className="stat-label mb-1">{m.label}</p>
                  <p className={`text-xl font-bold font-mono tracking-tight ${isSelected ? 'text-accent' : 'text-ink'}`}>
                    {formatValue(m.id, value)}
                  </p>
                </button>
              );
            })}
          </div>

          {selectedDef && (
            <div className="rounded-xl bg-canvas border border-border p-4">
              <div className="flex flex-wrap items-baseline gap-2 mb-1.5">
                <span className="font-semibold text-sm text-ink">{selectedDef.label}</span>
                <code className="text-xs font-mono bg-canvas-raised border border-border rounded-lg px-2 py-0.5 text-accent">
                  {selectedDef.formula}
                </code>
              </div>
              <p className="text-sm text-ink-secondary mb-1">{selectedDef.summary}</p>
              <p className="text-xs text-ink-muted">{selectedDef.example}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
