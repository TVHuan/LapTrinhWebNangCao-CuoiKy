import { EmptyState } from './empty-state';
import { Pagination } from './pagination';
import { Skeleton } from './skeleton';

import type { PaginationProps } from './pagination';
import type { ReactNode } from 'react';

export interface DataTableColumn<T> {
  key: string;
  header: string;
  className?: string;
  render: (row: T) => ReactNode;
}

export interface DataTableProps<T> {
  columns: ReadonlyArray<DataTableColumn<T>>;
  rows: ReadonlyArray<T>;
  getRowKey: (row: T) => string;
  loading?: boolean;
  /** An existing result is being refreshed; retain it instead of showing skeletons. */
  refreshing?: boolean;
  emptyTitle: string;
  emptyDescription?: string;
  pagination?: PaginationProps;
  caption?: string;
}

export function DataTable<T>({
  columns,
  rows,
  getRowKey,
  loading = false,
  refreshing = false,
  emptyTitle,
  emptyDescription,
  pagination,
  caption,
}: DataTableProps<T>) {
  if (loading) {
    return (
      <div
        role="status"
        aria-label="Loading data"
        aria-live="polite"
        className="space-y-2 rounded-xl border border-[#e1e9e5] bg-white p-4"
      >
        {Array.from({ length: 5 }).map((_, index) => (
          <Skeleton key={index} className="h-10 w-full" />
        ))}
      </div>
    );
  }

  if (rows.length === 0) {
    return (
      <div aria-busy={refreshing || undefined}>
        <EmptyState title={emptyTitle} description={emptyDescription} />
      </div>
    );
  }

  return (
    <div className="space-y-4" aria-busy={refreshing || undefined}>
      {/* Dưới 640px: mỗi dòng thành một thẻ, mỗi ô có nhãn cột ở trước (CSS thuần, không render hai lần). */}
      <div className="overflow-x-auto rounded-2xl border border-[#e1e9e5] bg-white shadow-xs max-sm:overflow-visible">
        <table className="w-full border-collapse text-left text-sm text-[#172c29] max-sm:block">
          {caption && <caption className="sr-only">{caption}</caption>}
          <thead className="bg-[#f2f6f2] text-xs font-semibold uppercase tracking-wider text-[#52675c] max-sm:sr-only">
            <tr>
              {columns.map((column) => (
                <th
                  key={column.key}
                  scope="col"
                  className={`px-4 py-3.5 ${column.className ?? ''}`}
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e1e9e5] max-sm:block">
            {rows.map((row) => (
              <tr
                key={getRowKey(row)}
                className="transition-colors hover:bg-[#fafaf7] max-sm:block max-sm:space-y-2 max-sm:px-4 max-sm:py-3.5"
              >
                {columns.map((column) => (
                  <td
                    key={column.key}
                    data-label={column.header}
                    className={`px-4 py-3 align-top ${column.className ?? ''} max-sm:block max-sm:p-0 max-sm:text-left max-sm:before:mb-1 max-sm:before:block max-sm:before:text-[11px] max-sm:before:font-semibold max-sm:before:uppercase max-sm:before:tracking-wider max-sm:before:text-[#52675c] max-sm:before:content-[attr(data-label)]`}
                  >
                    {column.render(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {pagination && <Pagination {...pagination} />}
    </div>
  );
}
