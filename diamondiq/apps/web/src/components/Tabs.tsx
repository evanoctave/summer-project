import { useRef } from 'react';
import { useIndicator } from '../lib/motion';

export interface TabDef<K extends string = string> {
  key: K;
  label: string;
  /** Optional small count rendered after the label. */
  count?: number | string;
}

interface Props<K extends string> {
  tabs: TabDef<K>[];
  value: K;
  onChange: (key: K) => void;
  className?: string;
  /** Accent color for the sliding underline; defaults to the brand green. */
  accent?: string;
}

/** Horizontal tabs with an underline that slides to the selected tab. */
export default function Tabs<K extends string>({ tabs, value, onChange, className = '', accent }: Props<K>) {
  const ref = useRef<HTMLDivElement>(null);
  const ind = useIndicator(ref, value);

  return (
    <div ref={ref} role="tablist" className={`tabs ${className}`}>
      {tabs.map((t) => (
        <button
          key={t.key}
          role="tab"
          data-key={t.key}
          aria-selected={t.key === value}
          onClick={() => onChange(t.key)}
          style={t.key === value && accent ? { color: accent } : undefined}
        >
          {t.label}
          {t.count !== undefined && (
            <span className="ml-1.5 text-2xs font-bold text-ink-muted align-middle">{t.count}</span>
          )}
        </button>
      ))}
      <span
        aria-hidden
        className="tabs-indicator"
        style={{
          left: ind.left,
          width: ind.width,
          opacity: ind.ready ? 1 : 0,
          backgroundColor: accent,
        }}
      />
    </div>
  );
}
