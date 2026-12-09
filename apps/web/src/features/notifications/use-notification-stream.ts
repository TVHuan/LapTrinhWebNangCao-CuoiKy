'use client';
import { useCallback, useEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import { fetchUnreadCount } from './client';
import type { Locale, UnreadCount } from '@ltwnc/shared';
export type StreamConnectionState = 'connecting' | 'live' | 'reconnecting' | 'polling';
export interface UseNotificationStreamOptions {
  locale: Locale;
  userId?: string;
  initialUnreadCount?: number;
  enabled?: boolean;
  onNewNotification?: () => void;
}
type Snapshot = { unreadCount: number; connectionState: StreamConnectionState; revision?: string };
const LIVE_RECONCILE_MS = 5 * 60_000;
// A store exists only while at least one authenticated consumer is mounted. No
// tokens or account data survive the last unsubscribe (logout/account switches).
class NotificationChannel {
  snapshot: Snapshot = { unreadCount: 0, connectionState: 'connecting' };
  listeners = new Set<() => void>();
  changes = new Set<() => void>();
  source: EventSource | null = null;
  timer: ReturnType<typeof setTimeout> | null = null;
  reconcileTimer: ReturnType<typeof setInterval> | null = null;
  pending: Promise<void> | null = null;
  retries = 0;
  received = false;
  generation = 0;
  events = 0;
  openedAt = 0;
  lastRefreshAt = 0;
  constructor(readonly locale: Locale) {}
  update(patch: Partial<Snapshot>) {
    this.snapshot = { ...this.snapshot, ...patch };
    this.listeners.forEach((fn) => fn());
  }
  accept(value: UnreadCount) {
    if (!Number.isFinite(value.count)) return;
    const changed =
      this.received &&
      (value.count !== this.snapshot.unreadCount ||
        (value.revision !== undefined && value.revision !== this.snapshot.revision));
    this.received = true;
    this.update({ unreadCount: value.count, revision: value.revision });
    if (changed) this.changes.forEach((fn) => fn());
  }
  refresh = () => {
    if (this.pending) return this.pending;
    const generation = this.generation;
    const events = this.events;
    this.lastRefreshAt = Date.now();
    this.pending = fetchUnreadCount(this.locale)
      .then((res) => {
        if (
          this.generation === generation &&
          this.listeners.size &&
          events === this.events &&
          res.ok &&
          res.data
        )
          this.accept(res.data);
      })
      .finally(() => {
        if (this.generation === generation) this.pending = null;
      });
    return this.pending;
  };
  connect = () => {
    if (!this.listeners.size || document.hidden) return;
    this.source?.close();
    if (typeof EventSource === 'undefined') {
      this.update({ connectionState: 'polling' });
      void this.refresh();
      return;
    }
    this.openedAt = Date.now();
    const source = new EventSource('/api/notifications/stream');
    this.source = source;
    this.update({ connectionState: this.retries ? 'reconnecting' : 'connecting' });
    source.onopen = () => {
      if (source !== this.source) return;
      this.openedAt = Date.now();
      this.update({ connectionState: 'live' });
    };
    const event = (message: MessageEvent) => {
      if (source !== this.source) return;
      try {
        const data = JSON.parse(String(message.data)) as UnreadCount & { unreadCount?: number };
        this.events += 1;
        this.accept({ ...data, count: data.count ?? data.unreadCount! });
      } catch {
        void this.refresh();
      }
    };
    source.onmessage = event;
    source.addEventListener('unread-count', event);
    source.onerror = () => {
      if (source !== this.source) return;
      source.close();
      this.source = null;
      if (Date.now() - this.openedAt >= 30_000) this.retries = 0;
      this.retries += 1;
      const polling = this.retries > 3;
      this.update({ connectionState: polling ? 'polling' : 'reconnecting' });
      if (polling) void this.refresh();
      this.timer = setTimeout(
        this.connect,
        polling ? 60_000 : Math.min(15_000, 1000 * 2 ** this.retries),
      );
    };
  };
  visibility = () => {
    if (document.hidden) {
      this.source?.close();
      this.source = null;
      if (this.timer) clearTimeout(this.timer);
    } else {
      void this.refresh();
      this.connect();
    }
  };
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    if (this.listeners.size === 1) {
      this.connect();
      // Reconcile even with a live stream: catches missed events, same-count list
      // changes and events committed on another API instance. No overlap/hidden polling.
      // Stream đang live thì chỉ đối soát 5 phút/lần; mất kết nối thì 30 giây/lần.
      this.reconcileTimer = setInterval(() => {
        if (document.hidden) return;
        const live = this.snapshot.connectionState === 'live';
        if (live && Date.now() - this.lastRefreshAt < LIVE_RECONCILE_MS) return;
        void this.refresh();
      }, 30_000);
      document.addEventListener('visibilitychange', this.visibility);
    }
    return () => {
      this.listeners.delete(listener);
      if (this.listeners.size) return;
      this.generation += 1;
      this.source?.close();
      this.source = null;
      if (this.timer) clearTimeout(this.timer);
      if (this.reconcileTimer) clearInterval(this.reconcileTimer);
      document.removeEventListener('visibilitychange', this.visibility);
      this.pending = null;
      this.received = false;
      this.retries = 0;
      this.snapshot = { unreadCount: 0, connectionState: 'connecting' };
    };
  };
  getSnapshot = () => this.snapshot;
}
const channels = new Map<string, NotificationChannel>();
function channelFor(locale: Locale, userId?: string) {
  const key = `${locale}:${userId ?? 'session'}`;
  let channel = channels.get(key);
  if (!channel) {
    channel = new NotificationChannel(locale);
    if (channels.size >= 20) {
      for (const [oldKey, old] of channels) if (!old.listeners.size) channels.delete(oldKey);
    }
    channels.set(key, channel);
  }
  return channel;
}
export function useNotificationStream({
  locale,
  userId,
  initialUnreadCount = 0,
  enabled = true,
  onNewNotification,
}: UseNotificationStreamOptions) {
  const channel = useMemo(() => channelFor(locale, userId), [locale, userId]);
  const initial = useMemo<Snapshot>(
    () => ({ unreadCount: initialUnreadCount, connectionState: 'connecting' }),
    [initialUnreadCount],
  );
  const disabledSubscribe = useCallback(() => () => {}, []);
  const snapshot = useSyncExternalStore(
    enabled ? channel.subscribe : disabledSubscribe,
    channel.getSnapshot,
    () => initial,
  );
  const callback = useRef(onNewNotification);
  useEffect(() => {
    callback.current = onNewNotification;
  }, [onNewNotification]);
  useEffect(() => {
    if (!enabled) return;
    const changed = () => callback.current?.();
    channel.changes.add(changed);
    return () => {
      channel.changes.delete(changed);
    };
  }, [channel, enabled]);
  return {
    ...snapshot,
    unreadCount: channel.received ? snapshot.unreadCount : initialUnreadCount,
    /** Đã nhận số thật từ server (stream hoặc API) ít nhất một lần. */
    synced: enabled && channel.received,
    refreshUnreadCount: channel.refresh,
  };
}
