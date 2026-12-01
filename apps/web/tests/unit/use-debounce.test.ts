import { describe, it, expect, vi, afterEach } from 'vitest';

import { renderHook, act } from '@testing-library/react';

import { useDebounce } from '@/hooks/use-debounce';

describe('useDebounce', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('should delay value update', () => {
    vi.useFakeTimers();

    const { result, rerender } = renderHook(({ value }) => useDebounce(value, 500), {
      initialProps: {
        value: 'hello',
      },
    });

    rerender({
      value: 'world',
    });

    expect(result.current).toBe('hello');

    act(() => {
      vi.advanceTimersByTime(500);
    });

    expect(result.current).toBe('world');
  });

  it('should use default delay', () => {
    vi.useFakeTimers();

    const { result, rerender } = renderHook(({ value }) => useDebounce(value), {
      initialProps: {
        value: 'first',
      },
    });

    rerender({
      value: 'second',
    });

    act(() => {
      vi.advanceTimersByTime(500);
    });

    expect(result.current).toBe('second');
  });
});
