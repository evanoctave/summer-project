import { useEffect, useState } from 'react';
import type { PerformanceStatus, TrendDirection } from '../lib/types';
import { useCountUp, prefersReducedMotion } from '../lib/motion';

/** Status tints tuned for legibility on dark team-colored surfaces. */
export const STATUS_ON_DARK: Record<PerformanceStatus, string> = {
  'Hot': '#4ADE80',
  'Warm': '#FBBF24',
  'Neutral': '#CBD5E1',
  'Cold': '#FB7185',
  'Ice Cold': '#F43F5E',
};

/** Same scale for white cards. */
export const STATUS_ON_LIGHT: Record<PerformanceStatus, string> = {
  'Hot': '#0B6B45',
  'Warm': '#B7791F',
  'Neutral': '#5F666D',
  'Cold': '#B42318',
  'Ice Cold': '#7F1D1D',
};

interface Props {
  score: number;
  status: PerformanceStatus;
  /** Outer diameter in px. */
  size?: number;
  /** Rendered on a dark background? Picks ring tint + text color. */
  onDark?: boolean;
  trend?: TrendDirection;
  showLabel?: boolean;
  className?: string;
}

const TREND_GLYPH: Record<TrendDirection, string> = { heating: '▲', cooling: '▼', steady: '→' };

/** Animated arc that draws to `score` and counts the number up. */
export default function ScoreRing({ score, status, size = 104, onDark = false, trend, showLabel = true, className = '' }: Props) {
  const stroke = Math.max(4, Math.round(size / 15));
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const [drawn, setDrawn] = useState(prefersReducedMotion());
  const shown = useCountUp(score);
  const color = onDark ? STATUS_ON_DARK[status] : STATUS_ON_LIGHT[status];

  useEffect(() => {
    const t = setTimeout(() => setDrawn(true), 220);
    return () => clearTimeout(t);
  }, []);

  const numberSize = Math.round(size * 0.36);

  return (
    <div className={`flex flex-col items-center gap-1.5 flex-shrink-0 ${className}`}>
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden>
          <circle
            cx={size / 2} cy={size / 2} r={r} fill="none"
            stroke={onDark ? 'rgba(255,255,255,0.2)' : '#E3E8E1'}
            strokeWidth={stroke}
          />
          <circle
            cx={size / 2} cy={size / 2} r={r} fill="none"
            stroke={color}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={circ}
            strokeDashoffset={drawn ? circ - (score / 100) * circ : circ}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
            style={{ transition: 'stroke-dashoffset 1.1s cubic-bezier(0.22, 1, 0.36, 1), stroke 0.4s ease' }}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span
            className={`font-display font-extrabold leading-none num-tick ${onDark ? 'text-white' : 'text-ink'}`}
            style={{ fontSize: numberSize }}
          >
            {shown}
          </span>
        </div>
      </div>
      {showLabel && (
        <div className="flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full" style={{ background: color }} />
          <span className={`text-2xs font-bold uppercase tracking-[0.16em] ${onDark ? 'text-white/90' : 'text-ink-secondary'}`}>
            {status}
          </span>
          {trend && trend !== 'steady' && (
            <span className="text-2xs font-bold" style={{ color }} title={trend === 'heating' ? 'Heating up' : 'Cooling off'}>
              {TREND_GLYPH[trend]}
            </span>
          )}
        </div>
      )}
      <span className="sr-only">Recent form score {score} out of 100, {status}</span>
    </div>
  );
}
