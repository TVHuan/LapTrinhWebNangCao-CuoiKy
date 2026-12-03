import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { act, renderHook } from '@testing-library/react';

const fetchUnreadCountMock = vi.fn();

vi.mock('@/features/notifications/actions', () => ({
  fetchUnreadCountAction: (...args: unknown[]) => fetchUnreadCountMock(...args),
}));

import { useNotificationStream } from '@/features/notifications/use-notification-stream';

class FakeEventSource {
  static instances: FakeEventSource[] = [];
  readonly url: string;
  onopen: (() => void) | null = null;
  onmessage: ((event: MessageEvent) => void) | null = null;
  onerror: (() => void) | null = null;
  closed = false;
  listeners: Record<string, Array<(event: MessageEvent) => void>> = {};

  constructor(url: string) {
    this.url = url;
    FakeEventSource.instances.push(this);
  }

  addEventListener(type: string, cb: (event: MessageEvent) => void) {
    (this.listeners[type] ??= []).push(cb);
  }

  close() {
    this.closed = true;
  }

  open() {
    this.onopen?.();
  }

  emit(data: unknown, type?: string) {
    const event = new MessageEvent(type ?? 'message', {
      data: typeof data === 'string' ? data : JSON.stringify(data),
    });
    if (type) this.listeners[type]?.forEach((cb) => cb(event));
    else this.onmessage?.(event);
  }

  fail() {
    this.onerror?.();
  }
}

const latest = () => FakeEventSource.instances[FakeEventSource.instances.length - 1];

/** Lets pending promise callbacks (the mocked server action) settle inside act(). */
async function flush() {
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
  });
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
  FakeEventSource.instances = [];
  vi.stubGlobal('EventSource', FakeEventSource);
  fetchUnreadCountMock.mockResolvedValue({ ok: true, data: { count: 5 } });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('useNotificationStream (T09)', () => {
  it('opens one SSE connection, syncs the initial count and goes live on open', async () => {
    const { result } = renderHook(() =>
      useNotificationStream({ locale: 'en', initialUnreadCount: 1 }),
    );

    expect(result.current.unreadCount).toBe(1);
    expect(result.current.connectionState).toBe('connecting');
    expect(FakeEventSource.instances).toHaveLength(1);
    expect(latest().url).toBe('/api/notifications/stream');

    await flush();
    expect(fetchUnreadCountMock).toHaveBeenCalledWith('en');
    expect(result.current.unreadCount).toBe(5);

    act(() => latest().open());
    expect(result.current.connectionState).toBe('live');
  });

  it('handles the backend "unread-count" event type (NestJS MessageEvent)', async () => {
    const onNew = vi.fn();
    const { result } = renderHook(() =>
      useNotificationStream({ locale: 'vi', onNewNotification: onNew }),
    );
    await flush();
    act(() => latest().open());

    act(() => latest().emit({ count: 11 }, 'unread-count'));
    expect(result.current.unreadCount).toBe(11);
    expect(onNew).toHaveBeenCalledTimes(1);
  });

  it('updates the count from message payloads and notifies the consumer', async () => {
    const onNew = vi.fn();
    const { result } = renderHook(() =>
      useNotificationStream({ locale: 'vi', onNewNotification: onNew }),
    );
    await flush();
    act(() => latest().open());

    act(() => latest().emit({ unreadCount: 9 }));
    expect(result.current.unreadCount).toBe(9);

    act(() => latest().emit({ count: 3 }, 'notification'));
    expect(result.current.unreadCount).toBe(3);
    expect(onNew).toHaveBeenCalledTimes(2);

    // Unknown / malformed payloads fall back to re-fetching the count.
    fetchUnreadCountMock.mockResolvedValue({ ok: true, data: { count: 11 } });
    act(() => latest().emit('not json', 'unread'));
    await flush();
    expect(result.current.unreadCount).toBe(11);

    fetchUnreadCountMock.mockResolvedValue({ ok: true, data: { count: 12 } });
    act(() => latest().emit({ hello: 'world' }));
    await flush();
    expect(result.current.unreadCount).toBe(12);
    expect(onNew).toHaveBeenCalledTimes(4);
  });

  it('reconnects with exponential backoff after errors and resets retries once live', async () => {
    const { result } = renderHook(() => useNotificationStream({ locale: 'en' }));
    await flush();

    const first = latest();
    act(() => first.fail());
    expect(first.closed).toBe(true);
    expect(result.current.connectionState).toBe('reconnecting');

    act(() => vi.advanceTimersByTime(1999));
    expect(FakeEventSource.instances).toHaveLength(1);
    act(() => vi.advanceTimersByTime(1));
    expect(FakeEventSource.instances).toHaveLength(2);

    act(() => latest().fail());
    act(() => vi.advanceTimersByTime(3999));
    expect(FakeEventSource.instances).toHaveLength(2);
    act(() => vi.advanceTimersByTime(1));
    expect(FakeEventSource.instances).toHaveLength(3);

    act(() => latest().open());
    expect(result.current.connectionState).toBe('live');

    // Retries were reset: the next failure waits the base delay (2s) again.
    act(() => latest().fail());
    act(() => vi.advanceTimersByTime(2000));
    expect(FakeEventSource.instances).toHaveLength(4);
  });

  it('falls back to 30s polling after more than 3 consecutive SSE failures', async () => {
    const { result } = renderHook(() => useNotificationStream({ locale: 'en' }));
    await flush();

    for (let attempt = 0; attempt < 3; attempt += 1) {
      act(() => latest().fail());
      act(() => vi.advanceTimersByTime(15_000));
    }
    expect(FakeEventSource.instances).toHaveLength(4);

    act(() => latest().fail());
    expect(result.current.connectionState).toBe('polling');

    fetchUnreadCountMock.mockClear();
    fetchUnreadCountMock.mockResolvedValue({ ok: true, data: { count: 42 } });
    act(() => vi.advanceTimersByTime(30_000));
    await flush();

    expect(fetchUnreadCountMock).toHaveBeenCalledTimes(1);
    expect(result.current.unreadCount).toBe(42);
    expect(FakeEventSource.instances).toHaveLength(4);
  });

  it('closes the source and cancels timers on unmount', async () => {
    const { unmount } = renderHook(() => useNotificationStream({ locale: 'en' }));
    await flush();
    const source = latest();
    act(() => source.fail());

    unmount();
    act(() => vi.advanceTimersByTime(60_000));

    expect(source.closed).toBe(true);
    expect(FakeEventSource.instances).toHaveLength(1);

    const { unmount: unmountLive } = renderHook(() => useNotificationStream({ locale: 'en' }));
    const live = latest();
    unmountLive();
    expect(live.closed).toBe(true);
  });

  it('does nothing while disabled and polls when EventSource is unavailable', async () => {
    renderHook(() => useNotificationStream({ locale: 'en', enabled: false }));
    expect(FakeEventSource.instances).toHaveLength(0);
    expect(fetchUnreadCountMock).not.toHaveBeenCalled();

    vi.stubGlobal('EventSource', undefined);
    const { result } = renderHook(() => useNotificationStream({ locale: 'en' }));
    await flush();
    expect(fetchUnreadCountMock).toHaveBeenCalledTimes(1);
    expect(result.current.connectionState).toBe('polling');

    fetchUnreadCountMock.mockResolvedValue({ ok: true, data: { count: 7 } });
    act(() => vi.advanceTimersByTime(30_000));
    await flush();
    expect(fetchUnreadCountMock).toHaveBeenCalledTimes(2);
    expect(result.current.unreadCount).toBe(7);
  });

  it('refreshUnreadCount re-reads the count on demand and ignores failed responses', async () => {
    const { result } = renderHook(() => useNotificationStream({ locale: 'en' }));
    await flush();

    fetchUnreadCountMock.mockResolvedValue({ ok: false, error: { statusCode: 500 } });
    await act(() => result.current.refreshUnreadCount());
    expect(result.current.unreadCount).toBe(5);

    fetchUnreadCountMock.mockResolvedValue({ ok: true, data: { count: 0 } });
    await act(() => result.current.refreshUnreadCount());
    expect(result.current.unreadCount).toBe(0);
  });
});
