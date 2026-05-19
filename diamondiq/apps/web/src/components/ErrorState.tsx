interface Props {
  message: string;
  onRetry?: () => void;
}

export default function ErrorState({ message, onRetry }: Props) {
  return (
    <div className="rounded-lg border border-red-900/50 bg-red-950/20 p-6 my-6">
      <p className="text-sm font-medium text-red-400 mb-1">Something went wrong</p>
      <p className="text-sm text-gray-400">{message}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="mt-4 text-xs px-3 py-1.5 rounded border border-surface-border text-gray-300 hover:bg-surface-700 transition-colors"
        >
          Try again
        </button>
      )}
    </div>
  );
}
