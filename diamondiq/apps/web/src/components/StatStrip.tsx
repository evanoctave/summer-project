import { useCountUp } from '../lib/motion';

export interface StripStat {
  label: string;
  value: string | number;
  /** Full name shown on hover. */
  title?: string;
}

function Cell({ s, accent }: { s: StripStat; accent?: string }) {
  const isNum = typeof s.value === 'number';
  const ticked = useCountUp(isNum ? (s.value as number) : 0, 800);
  const shown = isNum ? ticked : (s.value === '' || s.value == null ? '—' : s.value);
  return (
    <div className="px-4 py-4 text-center border-border" title={s.title}>
      <p className="stat-label mb-1">{s.label}</p>
      <p
        className="font-display text-3xl font-bold text-ink leading-none tabular-nums transition-colors duration-200"
        onMouseEnter={(e) => { if (accent) (e.currentTarget as HTMLElement).style.color = accent; }}
        onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.color = ''; }}
      >
        {shown}
      </p>
    </div>
  );
}

/**
 * Counting stats as one ruled row — a box score line, not a grid of cards.
 * The rate stats that carry the headline live in the banner's slash line.
 * Column count comes from `--cols` (see `.stat-strip` in index.css).
 */
export default function StatStrip({ stats, accent }: { stats: StripStat[]; accent?: string }) {
  return (
    <div className="card overflow-hidden animate-rise" style={{ animationDelay: '80ms' }}>
      <div
        className="stat-strip grid grid-cols-3 divide-x divide-y sm:divide-y-0 divide-border"
        style={{ ['--cols' as string]: stats.length }}
      >
        {stats.map((s) => <Cell key={s.label} s={s} accent={accent} />)}
      </div>
    </div>
  );
}
