import { useRef } from 'react';
import { TrendingUp, BarChart3, ArrowUpRight } from 'lucide-react';
import SearchBar from './SearchBar';
import { PlayerSearchResult } from '../lib/types';
import { teamColor, contrastText } from '../lib/teamColors';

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
          <h1 className="font-display font-extrabold uppercase text-ink mb-5
                         text-[44px] sm:text-[60px] lg:text-[72px] leading-[0.92] tracking-[-0.01em]">
            Read the form<br />before the<br />box score does.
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

/**
 * A miniature of the real player banner, so the landing page promises exactly
 * the artifact the product delivers. Illustrative figures, not live data.
 */
function PreviewCard() {
  const team = teamColor(119); // Dodgers

  return (
    <div className="rounded-3xl overflow-hidden shadow-card" style={{ backgroundColor: team.dark }}>
      <div className="h-1.5 w-full" style={{ backgroundColor: team.bright }} />

      <div className="p-7 flex flex-col gap-6">
        <div className="flex items-center gap-3">
          <span
            className="font-display text-2xs font-bold uppercase tracking-[0.16em] px-2 py-0.5 rounded"
            style={{ backgroundColor: team.bright, color: contrastText(team.bright) }}
          >
            LAD
          </span>
          <span className="text-2xs font-semibold uppercase tracking-[0.14em] text-white/75">
            Los Angeles Dodgers · DH
          </span>
        </div>

        <h2 className="font-display text-[40px] font-extrabold uppercase text-white leading-[0.9]">
          Shohei Ohtani
        </h2>

        <div className="flex items-end justify-between gap-4 pt-5 border-t border-white/10">
          <div className="flex items-end gap-3">
            {[
              { label: 'AVG', value: '.312' },
              { label: 'OBP', value: '.402' },
              { label: 'SLG', value: '.602' },
            ].map((s, i) => (
              <div key={s.label} className="flex items-end gap-3">
                {i > 0 && <span className="font-display text-3xl font-light text-white/30 leading-none pb-0.5">/</span>}
                <div>
                  <p className="text-2xs uppercase tracking-[0.18em] text-white/70 font-semibold mb-0.5">{s.label}</p>
                  <p className="font-display text-[32px] font-extrabold text-white leading-none">{s.value}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="text-right flex-shrink-0">
            <p className="text-2xs uppercase tracking-[0.18em] text-white/70 font-semibold mb-0.5">Form</p>
            <p className="font-display text-[32px] font-extrabold leading-none" style={{ color: '#4ADE80' }}>86</p>
          </div>
        </div>

        <div>
          <p className="text-2xs uppercase tracking-[0.18em] text-white/70 font-semibold mb-2">
            Last 10 games
          </p>
          <MiniSparkline />
        </div>

        <p className="text-xs text-white/80 leading-relaxed border-t border-white/10 pt-4">
          Strong contact and power production across the recent sample.
          OPS trending upward over the last 10 games.
        </p>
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
        stroke="#4ADE80"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Last dot */}
      {(() => {
        const last = coords[coords.length - 1].split(',');
        return <circle cx={last[0]} cy={last[1]} r="3" fill="#4ADE80" />;
      })()}
    </svg>
  );
}
