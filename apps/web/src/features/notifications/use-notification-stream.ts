'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { fetchUnreadCountAction } from './actions';

import type { Locale } from '@ltwnc/shared';

export type StreamConnectionState = 'connecting' | 'live' | 'reconnecting' | 'polling';

export interface UseNotificationStreamOptions {
  locale: Locale;
  initialUnreadCount?: number;
  enabled?: boolean;
  onNewNotification?: () => void;
}

const MAX_SSE_RETRIES = 3;
const POLL_INTERVAL_MS = 30_000;

/**
 * Maintains at most one SSE connection per mounted notification consumer,
 * with exponential backoff reconnect and automatic polling fallback.
 */
export function useNotificationStream({
  locale,
  initialUnreadCount = 0,
  enabled = true,
  onNewNotification,
}: UseNotificationStreamOptions) {
  const [unreadCount, setUnreadCount] = useState(initialUnreadCount);
  const [connectionState, setConnectionState] = useState<StreamConnectionState>('connecting');
  const retriesRef = useRef(0);
  const onNewRef = useRef(onNewNotification);

  useEffect(() => {
    onNewRef.current = onNewNotification;
  }, [onNewNotification]);

  const refreshUnreadCount = useCallback(async () => {
    const res = await fetchUnreadCountAction(locale);
    if (res.ok && res.data) {
      setUnreadCount(res.data.count);
    }
  }, [locale]);

  useEffect(() => {
    if (!enabled) return;

    let active = true;
    let eventSource: EventSource | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let pollTimer: ReturnType<typeof setInterval> | null = null;

    void fetchUnreadCountAction(locale).then((res) => {
      if (active && res.ok && res.data) {
        setUnreadCount(res.data.count);
      }
    });

    const startPolling = () => {
      if (!active || pollTimer) return;
      setConnectionState('polling');
      pollTimer = setInterval(() => {
        void fetchUnreadCountAction(locale).then((res) => {
          if (active && res.ok && res.data) {
            setUnreadCount(res.data.count);
          }
        });
      }, POLL_INTERVAL_MS);
    };

    const connect = () => {
      if (!active || typeof EventSource === 'undefined') {
        if (typeof EventSource === 'undefined') {
          pollTimer = setInterval(() => {
            void fetchUnreadCountAction(locale).then((res) => {
              if (active && res.ok && res.data) {
                setUnreadCount(res.data.count);
              }
            });
          }, POLL_INTERVAL_MS);
        }
        return;
      }

      if (retriesRef.current > 0) {
        setConnectionState('reconnecting');
      }
      eventSource = new EventSource('/api/notifications/stream');

      eventSource.onopen = () => {
        if (!active) return;
        retriesRef.current = 0;
        setConnectionState('live');
      };

      const handleEvent = (event: MessageEvent) => {
        if (!active) return;
        try {
          const parsed = JSON.parse(String(event.data)) as { unreadCount?: number; count?: number };
          if (typeof parsed.unreadCount === 'number') {
            setUnreadCount(parsed.unreadCount);
          } else if (typeof parsed.count === 'number') {
            setUnreadCount(parsed.count);
          } else {
            void fetchUnreadCountAction(locale).then((res) => {
              if (active && res.ok && res.data) {
                setUnreadCount(res.data.count);
              }
            });
          }
        } catch {
          void fetchUnreadCountAction(locale).then((res) => {
            if (active && res.ok && res.data) {
              setUnreadCount(res.data.count);
            }
          });
        }
        onNewRef.current?.();
      };

      eventSource.onmessage = handleEvent;
      eventSource.addEventListener('notification', handleEvent);
      eventSource.addEventListener('unread', handleEvent);

      eventSource.onerror = () => {
        eventSource?.close();
        eventSource = null;
        if (!active) return;

        retriesRef.current += 1;
        if (retriesRef.current > MAX_SSE_RETRIES) {
          startPolling();
          return;
        }
        setConnectionState('reconnecting');
        const delayMs = Math.min(15_000, 1000 * 2 ** retriesRef.current);
        reconnectTimer = setTimeout(connect, delayMs);
      };
    };

    connect();

    return () => {
      active = false;
      eventSource?.close();
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (pollTimer) clearInterval(pollTimer);
    };
  }, [enabled, locale]);

  return {
    unreadCount,
    setUnreadCount,
    connectionState,
    refreshUnreadCount,
  };
}
