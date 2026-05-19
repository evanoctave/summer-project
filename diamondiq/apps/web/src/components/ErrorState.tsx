import { AlertCircle, RefreshCw } from 'lucide-react';

interface Props {
  message: string;
  onRetry?: () => void;
}

export default function ErrorState({ message, onRetry }: Props) {
  return (
    <div className="rounded-2xl border border-cold-DEFAULT/20 bg-cold-bg p-5 my-6">
      <div className="flex items-start gap-3">
        <AlertCircle size={16} className="text-cold-DEFAULT flex-shrink-0 mt-0.5" strokeWidth={2} />
        <div className="flex-1">
          <p className="text-sm font-semibold text-cold-DEFAULT mb-0.5">Something went wrong</p>
          <p className="text-sm text-ink-secondary">{message}</p>
          {onRetry && (
            <button
              onClick={onRetry}
              className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-ink-secondary hover:text-ink transition-colors"
            >
              <RefreshCw size={12} strokeWidth={2} />
              Try again
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
