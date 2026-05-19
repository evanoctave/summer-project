interface Props {
  message?: string;
}

export default function LoadingState({ message = 'Loading...' }: Props) {
  return (
    <div className="flex flex-col items-center justify-center py-20 gap-4">
      <div className="w-8 h-8 border-[2.5px] border-border border-t-accent rounded-full animate-spin" />
      <p className="text-sm text-ink-muted">{message}</p>
    </div>
  );
}

export function SkeletonCard() {
  return (
    <div className="card p-5 flex flex-col gap-3">
      <div className="skeleton h-3 w-14 rounded" />
      <div className="skeleton h-8 w-20 rounded" />
    </div>
  );
}

export function SkeletonProfile() {
  return (
    <div className="card p-6 mb-6">
      <div className="flex items-center gap-4">
        <div className="skeleton w-14 h-14 rounded-full" />
        <div className="flex flex-col gap-2 flex-1">
          <div className="skeleton h-6 w-48 rounded" />
          <div className="skeleton h-4 w-32 rounded" />
        </div>
      </div>
      <div className="grid grid-cols-4 gap-4 mt-5 pt-5 border-t border-border">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="flex flex-col gap-1.5">
            <div className="skeleton h-2.5 w-10 rounded" />
            <div className="skeleton h-4 w-16 rounded" />
          </div>
        ))}
      </div>
    </div>
  );
}
