interface Props {
  message?: string;
}

export default function LoadingState({ message = 'Loading...' }: Props) {
  return (
    <div className="flex flex-col items-center justify-center py-20 gap-4 animate-fade">
      <div className="w-8 h-8 border-[2.5px] border-border border-t-accent rounded-full animate-spin" />
      <p className="text-sm text-ink-muted">{message}</p>
    </div>
  );
}

export function SkeletonCard() {
  return (
    <div className="card p-5 flex flex-col gap-3">
      <div className="skeleton h-3 w-14" />
      <div className="skeleton h-8 w-20" />
    </div>
  );
}

export function SkeletonProfile() {
  return (
    <div className="rounded-3xl overflow-hidden mb-5 bg-canvas-raised border border-border animate-fade">
      <div className="h-1.5 w-full skeleton rounded-none" />
      <div className="px-6 sm:px-9 pt-7 pb-6">
        <div className="flex items-start gap-6">
          <div className="skeleton w-[86px] h-[86px] sm:w-[104px] sm:h-[104px] rounded-full" />
          <div className="flex flex-col gap-3 flex-1 pt-2">
            <div className="skeleton h-3 w-40" />
            <div className="skeleton h-10 w-3/4 max-w-md" />
            <div className="skeleton h-3 w-28" />
          </div>
        </div>
        <div className="mt-6 pt-6 border-t border-border flex items-end justify-between">
          <div className="flex gap-6">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex flex-col gap-2">
                <div className="skeleton h-2.5 w-8" />
                <div className="skeleton h-10 w-20" />
              </div>
            ))}
          </div>
          <div className="skeleton w-[104px] h-[104px] rounded-full" />
        </div>
      </div>
      <div className="px-6 sm:px-9 py-4 bg-black/5 border-t border-border grid grid-cols-3 lg:grid-cols-6 gap-4">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="flex flex-col gap-1.5">
            <div className="skeleton h-2.5 w-10" />
            <div className="skeleton h-4 w-16" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function SkeletonTable({ rows = 8, cols = 6 }: { rows?: number; cols?: number }) {
  return (
    <div className="card overflow-hidden animate-fade">
      <div className="px-5 py-4 border-b border-border">
        <div className="skeleton h-3 w-32" />
      </div>
      <div className="divide-y divide-border/60">
        {[...Array(rows)].map((_, r) => (
          <div key={r} className="flex items-center gap-4 px-5 py-3">
            {[...Array(cols)].map((_, c) => (
              <div key={c} className="skeleton h-3.5" style={{ width: c === 1 ? '28%' : '10%' }} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function SkeletonPanel({ lines = 4 }: { lines?: number }) {
  return (
    <div className="card p-6 flex flex-col gap-3 animate-fade">
      <div className="skeleton h-3 w-32" />
      {[...Array(lines)].map((_, i) => (
        <div key={i} className="skeleton h-3.5" style={{ width: `${90 - i * 12}%` }} />
      ))}
    </div>
  );
}
