interface Props {
  label: string;
  value: string | number;
  sub?: string;
  highlight?: boolean;
}

export default function StatCard({ label, value, sub, highlight }: Props) {
  return (
    <div className={`rounded-lg border p-4 flex flex-col gap-1 ${
      highlight
        ? 'border-accent-blue/40 bg-accent-blue/5'
        : 'border-surface-border bg-surface-700'
    }`}>
      <span className="text-xs text-gray-500 uppercase tracking-wider font-medium">{label}</span>
      <span className={`text-2xl font-bold font-mono ${highlight ? 'text-accent-blue' : 'text-white'}`}>
        {value === '' || value === undefined || value === null ? 'N/A' : value}
      </span>
      {sub && <span className="text-xs text-gray-500">{sub}</span>}
    </div>
  );
}
