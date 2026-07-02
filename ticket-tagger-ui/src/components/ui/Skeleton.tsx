interface SkeletonProps {
  className?: string;
  height?: string;
  width?: string;
  rounded?: string;
}

export function Skeleton({
  className = '',
  height = 'h-4',
  width = 'w-full',
  rounded = 'rounded-md',
}: SkeletonProps) {
  return (
    <div
      className={`skeleton-shimmer ${height} ${width} ${rounded} ${className}`}
      aria-hidden="true"
    />
  );
}

export function SkeletonCard({ className = '' }: { className?: string }) {
  return (
    <div className={`bg-bg-panel rounded-xl border border-border-subtle p-6 shadow-md space-y-4 ${className}`}>
      <Skeleton height="h-5" width="w-2/3" />
      <Skeleton height="h-4" width="w-full" />
      <Skeleton height="h-4" width="w-5/6" />
      <div className="flex gap-3 pt-2">
        <Skeleton height="h-6" width="w-20" rounded="rounded-full" />
        <Skeleton height="h-6" width="w-20" rounded="rounded-full" />
      </div>
    </div>
  );
}

export function SkeletonRow() {
  return (
    <div className="flex items-center gap-4 px-6 py-4 border-b border-border-subtle">
      <div className="flex-1 space-y-2">
        <Skeleton height="h-4" width="w-1/2" />
        <Skeleton height="h-3" width="w-1/3" />
      </div>
      <Skeleton height="h-6" width="w-20" rounded="rounded-full" />
      <Skeleton height="h-6" width="w-20" rounded="rounded-full" />
      <Skeleton height="h-4" width="w-24" />
    </div>
  );
}

export function SkeletonTableBody({ rows = 8 }: { rows?: number }) {
  return (
    <div>
      {Array.from({ length: rows }).map((_, i) => (
        <SkeletonRow key={i} />
      ))}
    </div>
  );
}
