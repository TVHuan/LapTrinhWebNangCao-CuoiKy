import { Skeleton } from '@/components/ui/skeleton';

export default function Loading() {
  return (
    <div className="container section page-loading" role="status" aria-label="Đang tải / Loading">
      <div className="skeleton-grid">
        {[1, 2, 3].map((i) => (
          <Skeleton className="loading-skeleton" key={i} />
        ))}
      </div>
      <span className="sr-only">Đang tải / Loading…</span>
    </div>
  );
}
