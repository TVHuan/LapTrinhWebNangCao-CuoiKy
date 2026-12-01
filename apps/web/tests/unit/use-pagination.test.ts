import { describe, it, expect } from 'vitest';
import { renderHook, act } from '@testing-library/react';

import { usePagination } from '@/hooks/use-pagination';

describe('usePagination', () => {
  const data = Array.from({ length: 25 }, (_, index) => index + 1);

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
