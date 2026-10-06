import type { PerformanceStatus, TrendDirection } from '../lib/types';

const STATUS_BADGE: Record<PerformanceStatus, string> = {
  'Hot':      'bg-hot-bg text-hot-text',
  'Warm':     'bg-warm-bg text-warm-text',
  'Neutral':  'bg-canvas text-ink-secondary',
  'Cold':     'bg-cold-bg text-cold-text',
  'Ice Cold': 'bg-icecold-bg text-icecold-text',
};

const TREND_LABEL: Record<TrendDirection, string> = {
  heating: '▲ Heating up',
  cooling: '▼ Cooling off',
  steady: '→ Steady',
};

interface Props {
  status: PerformanceStatus;
  trend?: TrendDirection;
  className?: string;
}

export default function StatusBadge({ status, trend, className = '' }: Props) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <span className={`text-2xs font-bold uppercase tracking-widest px-2.5 py-1 rounded-full animate-scale-in ${STATUS_BADGE[status]}`}>
        {status}
      </span>
      {trend && (
        <span className={`text-2xs font-semibold ${trend === 'heating' ? 'text-hot-text' : trend === 'cooling' ? 'text-cold-text' : 'text-ink-muted'}`}>
          {TREND_LABEL[trend]}
        </span>
      )}
    </span>
  );
}
