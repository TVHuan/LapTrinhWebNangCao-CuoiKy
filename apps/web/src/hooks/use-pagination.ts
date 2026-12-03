'use client';

import { useMemo, useState } from 'react';

export function usePagination<T>(items: T[], pageSize: number = 10) {
  const [requestedPage, setCurrentPage] = useState(1);
  const size = Number.isFinite(pageSize) ? Math.max(1, Math.floor(pageSize)) : 10;

  const totalPages = Math.max(1, Math.ceil(items.length / size));
  // Derive a valid page immediately when filtering removes earlier pages.
  const currentPage = Number.isFinite(requestedPage)
    ? Math.min(totalPages, Math.max(1, Math.floor(requestedPage)))
    : 1;

  const currentItems = useMemo(() => {
    const startIndex = (currentPage - 1) * size;

    return items.slice(startIndex, startIndex + size);
  }, [items, currentPage, size]);

  const goToPage = (page: number) => {
    setCurrentPage(Math.min(Math.max(1, page), totalPages));
  };

  return {
    currentItems,
    currentPage,
    totalPages,
    goToPage,
    setCurrentPage,
  };
}
