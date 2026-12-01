import { describe, it, expect } from 'vitest';
import { renderHook, act } from '@testing-library/react';

import { usePagination } from '@/hooks/use-pagination';

describe('usePagination', () => {
  const data = Array.from({ length: 25 }, (_, index) => index + 1);
  it('keeps filtered results visible when a 240-item list shrinks while on a late page', () => {
    const all = Array.from({ length: 240 }, (_, index) => ({ id: index + 1 }));
    const { result, rerender } = renderHook(({ items }) => usePagination(items, 12), {
      initialProps: { items: all },
    });
    act(() => result.current.goToPage(20));
    expect(result.current.currentItems[0].id).toBe(229);
    rerender({ items: all.slice(0, 3) });
    expect(result.current.currentPage).toBe(1);
    expect(result.current.currentItems.map((x) => x.id)).toEqual([1, 2, 3]);
  });
  it('does not produce infinite pagination from an invalid page size', () => {
    const { result } = renderHook(() => usePagination(data, 0));
    expect(result.current.totalPages).toBe(25);
    expect(result.current.currentItems).toEqual([1]);
  });

  it('should return first page', () => {
    const { result } = renderHook(() => usePagination(data, 10));

    expect(result.current.currentPage).toBe(1);
    expect(result.current.currentItems).toHaveLength(10);
  });

  it('should calculate total pages', () => {
    const { result } = renderHook(() => usePagination(data, 10));

    expect(result.current.totalPages).toBe(3);
  });

  it('should navigate to next page', () => {
    const { result } = renderHook(() => usePagination(data, 10));

    act(() => {
      result.current.goToPage(2);
    });

    expect(result.current.currentPage).toBe(2);
    expect(result.current.currentItems[0]).toBe(11);
  });

  it('should prevent invalid page', () => {
    const { result } = renderHook(() => usePagination(data, 10));

    act(() => {
      result.current.goToPage(100);
    });

    expect(result.current.currentPage).toBe(3);
  });
});
