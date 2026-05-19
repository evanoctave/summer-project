import { useRef } from 'react';
import { TrendingUp, BarChart3, ArrowUpRight } from 'lucide-react';
import SearchBar from './SearchBar';
import { PlayerSearchResult } from '../lib/types';

interface Props {
  onPlayerSelect: (player: PlayerSearchResult) => void;
  selectedPlayerId?: number;
}

const CHIPS = ['Shohei Ohtani', 'Mookie Betts', 'Aaron Judge'];

const FEATURES = [
  {
    icon: <TrendingUp size={16} strokeWidth={2} />,
    title: 'Recent-form scoring',
    desc: 'Turn game logs into a simple Hot/Cold performance signal.',
  },
  {
    icon: <BarChart3 size={16} strokeWidth={2} />,
    title: 'Player comparisons',
    desc: 'Compare two players across key hitting or pitching metrics.',
  },
  {
    icon: <ArrowUpRight size={16} strokeWidth={2} />,
    title: 'Clean trend charts',
    desc: 'Visualize recent production without digging through box scores.',
  },
];

export default function Hero({ onPlayerSelect, selectedPlayerId }: Props) {
  const searchRef = useRef<HTMLInputElement>(null);

  return (
    <section className="max-w-8xl mx-auto px-5 sm:px-8 pt-16 pb-14 sm:pt-20 sm:pb-20">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-20 items-start">
        {/* Left: copy + search */}
        <div className="flex flex-col">
          {/* Eyebrow */}
          <span className="inline-flex items-center gap-1.5 text-accent text-xs font-semibold uppercase tracking-widest mb-5">
            <span className="w-4 h-px bg-accent" />
            MLB performance analytics
          </span>

          {/* Headline */}
          <h1 className="text-4xl sm:text-5xl lg:text-[56px] font-bold leading-[1.02] tracking-[-0.03em] text-ink mb-5">
            Understand player trends before the box score does.
          </h1>

          {/* Sub */}
          <p className="text-base sm:text-lg text-ink-secondary leading-relaxed mb-8 max-w-[480px]">
            DiamondIQ turns MLB player stats into clean dashboards,
            recent-form scores, and side-by-side comparisons.
          </p>

          {/* Search */}
          <div className="mb-5">
            <SearchBar
              onPlayerSelect={onPlayerSelect}
              selectedPlayerId={selectedPlayerId}
              placeholder="Search Shohei Ohtani, Mookie Betts, Aaron Judge…"
              inputRef={searchRef}
            />
          </div>

          {/* Quick chips */}
          <div className="flex flex-wrap gap-2 mb-10">
            <span className="text-xs text-ink-muted mr-1 self-center">Try:</span>
            {CHIPS.map((name) => (
              <button
                key={name}
                onClick={() => {
                  if (searchRef.current) {
                    searchRef.current.value = name;
                    searchRef.current.dispatchEvent(new Event('input', { bubbles: true }));
                    searchRef.current.focus();
                  }
                }}
                className="text-xs px-3 py-1.5 rounded-full border border-border bg-white text-ink-secondary
                           hover:border-accent hover:text-accent transition-colors duration-150 font-medium"
              >
                {name}
              </button>
            ))}
          </div>

          {/* Feature pills */}
          <div className="flex flex-col sm:flex-row gap-3">
            {FEATURES.map((f) => (
              <div key={f.title} className="flex items-start gap-3 p-3.5 rounded-2xl bg-white border border-border flex-1 shadow-card">
                <span className="mt-0.5 text-accent flex-shrink-0">{f.icon}</span>
                <div>
                  <p className="text-xs font-semibold text-ink">{f.title}</p>
                  <p className="text-xs text-ink-muted leading-snug mt-0.5">{f.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: preview card */}
        <div className="hidden lg:flex flex-col gap-4">
          <PreviewCard />
        </div>
      </div>
    </section>
  );
}

function PreviewCard() {
  return (
    <div className="relative">
      {/* Decorative ring */}
      <div className="absolute -inset-4 rounded-3xl bg-accent/4" />

      <div className="relative bg-white rounded-3xl border border-border shadow-card p-7 flex flex-col gap-5">
        {/* Player row */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center font-bold text-accent text-sm">
            SO
          </div>
          <div>
            <p className="text-sm font-semibold text-ink">Shohei Ohtani</p>
            <p className="text-xs text-ink-muted">Los Angeles Dodgers · DH</p>
          </div>
          <span className="ml-auto text-xs font-semibold text-hot-DEFAULT bg-hot-bg px-2.5 py-1 rounded-full">
            Hot
          </span>
        </div>

        {/* Score */}
        <div className="flex items-end gap-3 px-1">
          <div>
            <p className="text-2xs uppercase tracking-widest text-ink-muted mb-1">Recent Form Score</p>
            <p className="text-5xl font-bold tracking-tight text-ink">86</p>
          </div>
          <div className="pb-1 flex-1">
            <MiniSparkline />
          </div>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-3 gap-3 pt-1 border-t border-border">
          {[
            { label: 'AVG', value: '.312' },
            { label: 'OPS', value: '1.004' },
            { label: 'HR', value: '14' },
          ].map(({ label, value }) => (
            <div key={label} className="text-center">
              <p className="text-2xs uppercase tracking-widest text-ink-muted">{label}</p>
              <p className="text-lg font-bold tracking-tight text-ink font-mono">{value}</p>
            </div>
          ))}
        </div>

        {/* Summary */}
        <div className="rounded-xl bg-canvas p-3">
          <p className="text-xs text-ink-secondary leading-snug">
            Strong contact and power production across the recent sample. OPS trending upward over last 10 games.
          </p>
        </div>
      </div>
    </div>
  );
}

function MiniSparkline() {
  const points = [30, 55, 40, 70, 45, 80, 60, 90, 72, 86];
  const h = 48;
  const w = 160;
  const max = Math.max(...points);
  const min = Math.min(...points);
  const range = max - min || 1;
  const coords = points.map((v, i) => {
    const x = (i / (points.length - 1)) * w;
    const y = h - ((v - min) / range) * h;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  return (
    <svg viewBox={`0 0 ${w} ${h}`} width="100%" height={h} aria-hidden>
      <polyline
        points={coords.join(' ')}
        fill="none"
        stroke="#005C3A"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Last dot */}
      {(() => {
        const last = coords[coords.length - 1].split(',');
        return <circle cx={last[0]} cy={last[1]} r="3" fill="#005C3A" />;
      })()}
    </svg>
  );
}
