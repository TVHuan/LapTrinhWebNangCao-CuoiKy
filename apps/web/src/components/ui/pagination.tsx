import { Button } from './button';

export interface PaginationProps {
  page: number;
  limit: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  labels?: { previous: string; next: string; page: (page: number, total: number) => string };
}

const DEFAULT_LABELS = {
  previous: 'Previous',
  next: 'Next',
  page: (page: number, total: number) => `Page ${page} / ${total}`,
};

export function Pagination({
  page,
  totalPages,
  onPageChange,
  labels = DEFAULT_LABELS,
}: PaginationProps) {
  if (totalPages <= 1) return null;

  return (
    <nav aria-label="Pagination" className="flex items-center justify-between gap-3">
      <Button
        variant="outline"
        size="sm"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
      >
        {labels.previous}
      </Button>
      <span aria-live="polite" className="text-sm">
        {labels.page(page, totalPages)}
      </span>
      <Button
        variant="outline"
        size="sm"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
      >
        {labels.next}
      </Button>
    </nav>
  );
}
