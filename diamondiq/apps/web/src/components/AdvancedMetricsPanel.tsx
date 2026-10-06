import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { HittingStats, PitchingStats } from '../lib/types';
import Stagger from './motion/Stagger';

interface Props {
  stats: HittingStats | PitchingStats;
  group: 'hitting' | 'pitching';
  accent?: string;
}

interface MetricDef {
  id: string;
  label: string;
  formula: string;
  summary: string;
  example: string;
  /** League average and elite threshold, for the little scale. */
  scale: { avg: number; elite: number; lowerIsBetter?: boolean };
}

const HITTING_METRICS: MetricDef[] = [
  {
    id: 'woba',
    label: 'wOBA',
    formula: '(0.69×BB + 0.89×1B + 1.27×2B + 1.62×3B + 2.10×HR) / (AB + BB)',
    summary: 'Weighted on-base average. Assigns a run value to each way of reaching base — more accurate than OBP alone.',
    example: 'e.g. (0.69×50 + 0.89×80 + 1.27×25 + 1.62×3 + 2.10×15) / 400 ≈ .387. League avg ≈ .318, elite ≥ .400.',
    scale: { avg: 0.318, elite: 0.400 },
  },
  {
    id: 'iso',
    label: 'ISO',
    formula: 'SLG − AVG',
    summary: 'Isolated power. Strips singles out of slugging to measure raw extra-base power.',
    example: 'e.g. .580 (SLG) − .312 (AVG) = .268. League avg ≈ .140, elite ≥ .250.',
    scale: { avg: 0.140, elite: 0.250 },
  },
  {
    id: 'kPct',
    label: 'K%',
    formula: 'K ÷ (AB + BB)',
    summary: 'Strikeout rate. Share of plate appearances that end in a strikeout. Lower is better for hitters.',
    example: 'e.g. 88 K ÷ (350 AB + 50 BB) = 22.0%. League avg ≈ 22%, excellent ≤ 15%.',
    scale: { avg: 0.22, elite: 0.15, lowerIsBetter: true },
  },
  {
    id: 'bbPct',
    label: 'BB%',
    formula: 'BB ÷ (AB + BB)',
    summary: 'Walk rate. Share of plate appearances that result in a walk — measures plate discipline. Higher is better.',
    example: 'e.g. 50 BB ÷ (350 AB + 50 BB) = 12.5%. League avg ≈ 8%, elite ≥ 12%.',
    scale: { avg: 0.08, elite: 0.12 },
  },
];

const PITCHING_METRICS: MetricDef[] = [
  {
    id: 'kPct',
    label: 'K%',
    formula: 'K ÷ BF  (BF = IP×3 + H + BB)',
    summary: 'Strikeout rate against batters faced. Better than raw K total because it accounts for workload. Higher is better.',
    example: 'e.g. 200 K ÷ 700 BF = 28.6%. League avg ≈ 22%, elite ≥ 30%.',
    scale: { avg: 0.22, elite: 0.30 },
  },
  {
    id: 'bbPct',
    label: 'BB%',
    formula: 'BB ÷ BF  (BF = IP×3 + H + BB)',
    summary: 'Walk rate against batters faced. Measures command and control. Lower is better.',
    example: 'e.g. 50 BB ÷ 700 BF = 7.1%. League avg ≈ 8%, excellent ≤ 6%.',
    scale: { avg: 0.08, elite: 0.06, lowerIsBetter: true },
  },
  {
    id: 'fip',
    label: 'FIP',
    formula: '(13×HR + 3×BB − 2×K) ÷ IP + 3.20',
    summary: 'Fielding Independent Pitching. ERA-like number using only outcomes the pitcher controls — HR, BB, K. Lower is better.',
    example: 'e.g. (13×20 + 3×50 − 2×150) ÷ 180 + 3.20 = 3.81. League avg ≈ 4.00, elite ≤ 3.20.',
    scale: { avg: 4.00, elite: 3.20, lowerIsBetter: true },
  },
];

function formatValue(id: string, value: number | null): string {
  if (value === null) return '—';
  if (id === 'kPct' || id === 'bbPct') return `${(value * 100).toFixed(1)}%`;
  if (id === 'fip') return value.toFixed(2);
  return value.toFixed(3).replace(/^0\./, '.');
}

/** Where the value sits between "poor" and "elite" as 0–1, average at 0.5. */
function scalePosition(value: number, s: MetricDef['scale']): number {
  const span = Math.abs(s.elite - s.avg);
  const poor = s.lowerIsBetter ? s.avg + span : s.avg - span;
  const t = (value - poor) / (s.elite - poor);
  return Math.min(1, Math.max(0, t));
}

export default function AdvancedMetricsPanel({ stats, group, accent = '#005C3A' }: Props) {
  const [isOpen, setIsOpen] = useState(true);
  const [selectedMetric, setSelectedMetric] = useState<string | null>(null);

  const metrics = group === 'hitting' ? HITTING_METRICS : PITCHING_METRICS;
  const adv = stats.advancedMetrics as unknown as Record<string, number | null>;

  function handleCardClick(id: string) {
    setSelectedMetric(prev => (prev === id ? null : id));
  }

  const selectedDef = metrics.find(m => m.id === selectedMetric) ?? null;

  return (
    <div className="card overflow-hidden">
      <button
        onClick={() => setIsOpen(o => !o)}
        aria-expanded={isOpen}
        className="w-full flex items-center justify-between px-5 py-4 text-left hover:bg-canvas/60 transition-colors"
      >
        <span>
          <span className="eyebrow">Advanced Metrics</span>
          <span className="block text-2xs text-ink-muted mt-0.5">Tap a metric for the formula and where it sits on the league scale</span>
        </span>
        <ChevronDown
          size={16}
          strokeWidth={2.2}
          className="text-ink-muted transition-transform duration-300"
          style={{ transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)' }}
        />
      </button>

      <div
        className="grid transition-[grid-template-rows] duration-300 ease-out"
        style={{ gridTemplateRows: isOpen ? '1fr' : '0fr' }}
      >
        <div className="overflow-hidden">
          <div className="px-5 pb-5 border-t border-border pt-4">
            <Stagger className={`grid grid-cols-2 ${metrics.length === 4 ? 'sm:grid-cols-4' : 'sm:grid-cols-3'} gap-3 mb-3`} step={50}>
              {metrics.map(m => {
                const value = adv[m.id] ?? null;
                const isSelected = selectedMetric === m.id;
                const pos = value === null ? null : scalePosition(value, m.scale);
                return (
                  <button
                    key={m.id}
                    onClick={() => handleCardClick(m.id)}
                    aria-pressed={isSelected}
                    className={`rounded-xl p-3 text-center border transition-all duration-200 lift ${isSelected ? 'bg-white' : 'border-border bg-canvas hover:border-border-strong'}`}
                    style={isSelected ? { borderColor: accent, boxShadow: `0 0 0 3px ${accent}22` } : undefined}
                  >
                    <p className="stat-label mb-1">{m.label}</p>
                    <p className="text-xl font-bold font-mono tracking-tight text-ink" style={isSelected ? { color: accent } : undefined}>
                      {formatValue(m.id, value)}
                    </p>
                    {pos !== null && (
                      <div className="relative mt-2 h-1 rounded-full bg-border overflow-visible" title="poor → average → elite">
                        <span className="absolute left-1/2 -top-0.5 w-px h-2 bg-border-strong" aria-hidden />
                        <span
                          className="absolute -top-[3px] w-2.5 h-2.5 rounded-full border-2 border-white shadow transition-[left] duration-700 ease-out"
                          style={{ left: `calc(${pos * 100}% - 5px)`, backgroundColor: pos >= 0.5 ? accent : '#B42318' }}
                        />
                      </div>
                    )}
                  </button>
                );
              })}
            </Stagger>

            {selectedDef && (
              <div key={selectedDef.id} className="rounded-xl bg-canvas border border-border p-4 animate-rise">
                <div className="flex flex-wrap items-baseline gap-2 mb-1.5">
                  <span className="font-semibold text-sm text-ink">{selectedDef.label}</span>
                  <code className="text-xs font-mono bg-canvas-raised border border-border rounded-lg px-2 py-0.5" style={{ color: accent }}>
                    {selectedDef.formula}
                  </code>
                </div>
                <p className="text-sm text-ink-secondary mb-1">{selectedDef.summary}</p>
                <p className="text-xs text-ink-muted">{selectedDef.example}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
