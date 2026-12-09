import { Skeleton } from '@/components/ui/skeleton';

/** Skeleton for one candidate tab, shown inside the workspace while the page loads. */
export function CandidatePageLoading() {
  return (
    <div className="page-loading" role="status" aria-label="Đang tải / Loading">
      <div className="skeleton-grid">
        {[1, 2, 3].map((i) => (
          <Skeleton className="loading-skeleton" key={i} />
        ))}
      </div>
      <span className="sr-only">Đang tải / Loading…</span>
    </div>
  );
}
