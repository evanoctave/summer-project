interface Props {
  title?: string;
  subtitle?: string;
}

export default function EmptyState({
  title = 'Search for an MLB player to get started',
  subtitle = 'Enter a name above to view stats, trends, and the Hot/Cold performance score.',
}: Props) {
  return (
    <div className="flex flex-col items-center justify-center py-24 text-center">
      <div className="w-16 h-16 rounded-full bg-surface-700 flex items-center justify-center mb-6">
        <svg className="w-8 h-8 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
            d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 15.803a7.5 7.5 0 0010.607 0z" />
        </svg>
      </div>
      <h2 className="text-lg font-semibold text-gray-200 mb-2">{title}</h2>
      <p className="text-sm text-gray-500 max-w-sm">{subtitle}</p>
    </div>
  );
}
