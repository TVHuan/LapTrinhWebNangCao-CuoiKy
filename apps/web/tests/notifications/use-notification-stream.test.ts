import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import { act, renderHook, cleanup } from '@testing-library/react';
const read = vi.hoisted(() => vi.fn());
vi.mock('@/features/notifications/client', () => ({ fetchUnreadCount: read }));
import { useNotificationStream } from '@/features/notifications/use-notification-stream';
class Source {
  static instances: Source[] = [];
  onopen: (() => void) | null = null;
  onerror: (() => void) | null = null;
  onmessage: ((e: MessageEvent) => void) | null = null;
  listeners: Record<string, (e: MessageEvent) => void> = {};
  closed = false;
  constructor(readonly url: string) {
    Source.instances.push(this);
  }
  addEventListener(type: string, fn: (e: MessageEvent) => void) {
    this.listeners[type] = fn;
  }
  close() {
    this.closed = true;
  }
  emit(count: number, revision?: string) {
    this.listeners['unread-count'](
      new MessageEvent('unread-count', { data: JSON.stringify({ count, revision }) }),
    );
  }
}
const latest = () => Source.instances.at(-1)!;
const flush = () =>
  act(async () => {
    await Promise.resolve();
  });
beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
  Source.instances = [];
  vi.stubGlobal('EventSource', Source);
  read.mockResolvedValue({ ok: true, data: { count: 3, revision: 'a' } });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
describe('shared notification channel', () => {
  it('shares one stream across consumers without initial count GET or initial refresh', async () => {
    const changed = vi.fn();
    const a = renderHook(() => useNotificationStream({ locale: 'en', onNewNotification: changed }));
    const b = renderHook(() => useNotificationStream({ locale: 'en' }));
    expect(Source.instances).toHaveLength(1);
    expect(read).not.toHaveBeenCalled();
    act(() => {
      latest().onopen?.();
      latest().emit(3, 'a');
    });
    expect(a.result.current.connectionState).toBe('live');
    expect(b.result.current.unreadCount).toBe(3);
    expect(changed).not.toHaveBeenCalled();
    act(() => latest().emit(3, 'b'));
    expect(changed).toHaveBeenCalledTimes(1);
    a.unmount();
    expect(latest().closed).toBe(false);
    b.unmount();
    expect(latest().closed).toBe(true);
  });
  it('reconciles live streams so changes from another API instance reach the list', async () => {
    const changed = vi.fn();
    const { result } = renderHook(() =>
      useNotificationStream({ locale: 'en', onNewNotification: changed }),
    );
    act(() => latest().emit(3, 'a'));
    read.mockResolvedValue({ ok: true, data: { count: 3, revision: 'new-item-and-read' } });
    await act(async () => {
      vi.advanceTimersByTime(30_000);
    });
    expect(read).toHaveBeenCalledTimes(1);
    expect(changed).toHaveBeenCalledTimes(1);
    expect(result.current.unreadCount).toBe(3);
  });
  it('coalesces count refreshes and never subtracts an SSE-confirmed count twice', async () => {
    let resolve!: (value: unknown) => void;
    read.mockImplementation(() => new Promise((r) => (resolve = r)));
    const { result } = renderHook(() => useNotificationStream({ locale: 'vi' }));
    act(() => latest().emit(5, 'a'));
    void result.current.refreshUnreadCount();
    void result.current.refreshUnreadCount();
    expect(read).toHaveBeenCalledTimes(1);
    act(() => latest().emit(4, 'b'));
    await act(async () => resolve({ ok: true, data: { count: 5, revision: 'a' } }));
    expect(result.current.unreadCount).toBe(4);
  });
  it('fallback polling uses GET and reconnects after repeated failures', async () => {
    const { result } = renderHook(() => useNotificationStream({ locale: 'en' }));
    for (let attempt = 0; attempt < 4; attempt++) {
      act(() => latest().onerror?.());
      if (attempt < 3) act(() => vi.advanceTimersByTime(15000));
    }
    await flush();
    expect(result.current.connectionState).toBe('polling');
    const before = Source.instances.length;
    await act(async () => vi.advanceTimersByTime(60000));
    expect(Source.instances.length).toBeGreaterThan(before);
  });
  it('stops hidden polling and disconnects/reconciles on visibility changes', async () => {
    renderHook(() => useNotificationStream({ locale: 'en' }));
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    act(() => document.dispatchEvent(new Event('visibilitychange')));
    expect(latest().closed).toBe(true);
    await act(async () => vi.advanceTimersByTime(30000));
    expect(read).not.toHaveBeenCalled();
    Object.defineProperty(document, 'hidden', { configurable: true, value: false });
    act(() => document.dispatchEvent(new Event('visibilitychange')));
    await flush();
    expect(Source.instances).toHaveLength(2);
    expect(read).toHaveBeenCalledTimes(1);
  });
  it('supports browsers without EventSource and disabled consumers', async () => {
    renderHook(() => useNotificationStream({ locale: 'vi', enabled: false }));
    expect(Source.instances).toHaveLength(0);
    vi.stubGlobal('EventSource', undefined);
    const { result } = renderHook(() => useNotificationStream({ locale: 'en' }));
    await flush();
    expect(result.current.connectionState).toBe('polling');
    expect(result.current.unreadCount).toBe(3);
  });
  it('does not leak counts from the previous account after the last unsubscribe', () => {
    const a = renderHook(() => useNotificationStream({ locale: 'en' }));
    act(() => latest().emit(99));
    a.unmount();
    const b = renderHook(() => useNotificationStream({ locale: 'en' }));
    expect(b.result.current.unreadCount).toBe(0);
  });
});

it('switches stream and clears previous counts when the account changes in place', () => {
  const { result, rerender } = renderHook(
    ({ userId }) => useNotificationStream({ locale: 'en', userId }),
    { initialProps: { userId: 'account-a' } },
  );
  act(() => latest().emit(9, 'private-a'));
  const old = latest();
  rerender({ userId: 'account-b' });
  expect(old.closed).toBe(true);
  expect(result.current.unreadCount).toBe(0);
  expect(Source.instances).toHaveLength(2);
  act(() => latest().emit(2, 'private-b'));
  expect(result.current.unreadCount).toBe(2);
});
it('backs off when connections repeatedly open then immediately fail', () => {
  const { result } = renderHook(() => useNotificationStream({ locale: 'en', userId: 'unstable' }));
  for (let attempt = 0; attempt < 4; attempt++) {
    act(() => {
      latest().onopen?.();
      latest().onerror?.();
    });
    if (attempt < 3) act(() => vi.advanceTimersByTime(1000 * 2 ** (attempt + 1)));
  }
  expect(result.current.connectionState).toBe('polling');
});
