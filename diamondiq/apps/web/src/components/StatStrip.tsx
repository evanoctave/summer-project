export interface StripStat {
  label: string;
  value: string | number;
}

/**
 * Counting stats as one ruled row — a box score line, not a grid of cards.
 * The rate stats that carry the headline live in the banner's slash line.
 */
export default function StatStrip({ stats }: { stats: StripStat[] }) {
  return (
    <div className="card overflow-hidden animate-rise" style={{ animationDelay: '80ms' }}>
      <div className="grid grid-cols-3 sm:grid-cols-6 divide-x divide-y sm:divide-y-0 divide-border">
        {stats.map((s) => (
          <div key={s.label} className="px-4 py-4 text-center group">
            <p className="stat-label mb-1">{s.label}</p>
            <p className="font-display text-3xl font-bold text-ink leading-none tabular-nums
                          transition-colors duration-200 group-hover:text-accent">
              {s.value === '' || s.value == null ? '—' : s.value}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
