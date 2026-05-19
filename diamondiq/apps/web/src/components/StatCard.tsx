interface Props {
  label: string;
  value: string | number;
  sub?: string;
  highlight?: boolean;
}

export default function StatCard({ label, value, sub, highlight }: Props) {
  const displayValue = value === '' || value === undefined || value === null ? 'N/A' : value;

  return (
    <div className={`card p-4 sm:p-5 flex flex-col gap-1 transition-shadow duration-150 hover:shadow-card-hover ${
      highlight ? 'ring-1 ring-accent/20' : ''
    }`}>
      <span className="stat-label">{label}</span>
      <span className={`text-2xl sm:text-3xl font-bold tracking-tight font-mono ${
        highlight ? 'text-accent' : 'text-ink'
      }`}>
        {displayValue}
      </span>
      {sub && <span className="text-2xs text-ink-muted">{sub}</span>}
    </div>
  );
}
