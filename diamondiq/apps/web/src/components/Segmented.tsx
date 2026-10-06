import { useRef } from 'react';
import { useIndicator } from '../lib/motion';

export interface SegmentOption<V extends string = string> {
  value: V;
  label: string;
}

interface Props<V extends string> {
  options: SegmentOption<V>[];
  value: V;
  onChange: (v: V) => void;
  /** Thumb color; defaults to brand green. */
  accent?: string;
  className?: string;
  ariaLabel?: string;
}

/** Pill group whose selected background slides between segments. */
export default function Segmented<V extends string>({ options, value, onChange, accent, className = '', ariaLabel }: Props<V>) {
  const ref = useRef<HTMLDivElement>(null);
  const ind = useIndicator(ref, value);

  return (
    <div ref={ref} role="group" aria-label={ariaLabel} className={`segmented ${className}`}>
      <span
        aria-hidden
        className="segmented-thumb"
        style={{ left: ind.left, width: ind.width, opacity: ind.ready ? 1 : 0, backgroundColor: accent }}
      />
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          data-key={o.value}
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
