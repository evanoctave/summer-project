interface Props {
  size?: number;
  className?: string;
}

/**
 * The infield diamond seen from behind home plate, with the basepath redrawn as
 * a rising trend line — the two halves of the name in one mark.
 * Inherits `currentColor`, so it inverts cleanly on dark surfaces.
 */
export default function LogoMark({ size = 26, className = '' }: Props) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      role="img"
      aria-label="EvoAnalytics"
    >
      <path
        d="M12 1.6 22.4 12 12 22.4 1.6 12 12 1.6Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
        opacity="0.28"
      />
      {/* basepath as trend: home → first → second, climbing */}
      <path
        d="M6.4 15.2 10 11.6l2.9 2.3L17.6 8"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="17.6" cy="8" r="2.1" fill="currentColor" />
    </svg>
  );
}

export function LogoLockup({ size = 26 }: { size?: number }) {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark size={size} className="text-accent" />
      <span className="font-display text-[21px] font-extrabold uppercase tracking-[0.02em] text-ink leading-none">
        Evo<span className="text-accent">Analytics</span>&trade;
      </span>
    </span>
  );
}
