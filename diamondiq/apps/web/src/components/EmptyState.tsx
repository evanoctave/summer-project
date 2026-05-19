interface Props {
  title?: string;
  subtitle?: string;
}

export default function EmptyState({
  title = 'Start with a player search.',
  subtitle = 'Search any MLB player to view recent trends, season stats, and comparison insights.',
}: Props) {
  return (
    <div className="flex flex-col items-center text-center py-20 sm:py-28">
      <div className="w-16 h-16 rounded-full bg-canvas-raised border border-border flex items-center justify-center mb-6">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" className="text-ink-muted" aria-hidden>
          <path d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 15.803a7.5 7.5 0 0010.607 0z"
            stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      <h2 className="text-xl font-bold tracking-tight text-ink mb-2">{title}</h2>
      <p className="text-sm text-ink-secondary max-w-sm leading-relaxed">{subtitle}</p>
    </div>
  );
}
