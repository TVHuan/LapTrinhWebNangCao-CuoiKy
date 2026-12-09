'use client';

import { Bell } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState, useTransition } from 'react';

import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import enNotifications from '@/messages/en/notifications.json';
import viNotifications from '@/messages/vi/notifications.json';

import { markAllNotificationsReadAction, markNotificationReadAction } from '../actions';
import { toast } from 'sonner';
import { fetchNotifications } from '../client';
import { formatRelativeTime } from '@/lib/relative-time';
import { getNotificationHref } from '../notification-link';
import { useNotificationStream } from '../use-notification-stream';

import type { Locale, NotificationItem, UserRole } from '@ltwnc/shared';

export interface NotificationBellProps {
  locale: Locale;
  userId?: string;
  role?: UserRole;
  compact?: boolean;
  initialUnreadCount?: number;
}

export function NotificationBell({
  locale,
  userId,
  role,
  compact = false,
  initialUnreadCount = 0,
}: NotificationBellProps) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const labels = locale === 'en' ? enNotifications : viNotifications;
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [openingId, setOpeningId] = useState<string | null>(null);
  const [busyAll, setBusyAll] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scope = `${locale}:${userId ?? 'session'}`;
  const [sourceScope, setSourceScope] = useState(scope);
  if (sourceScope !== scope) {
    setSourceScope(scope);
    setItems([]);
    setOpen(false);
    setLoading(false);
    setHasLoaded(false);
    setError(null);
  }
  const requestSequence = useRef(0);
  useEffect(() => {
    requestSequence.current += 1;
    return () => {
      requestSequence.current += 1;
    };
  }, [locale, userId]);
  const containerRef = useRef<HTMLDivElement>(null);

  const loadRecent = useCallback(async () => {
    const sequence = ++requestSequence.current;
    setLoading(true);
    setError(null);
    const res = await fetchNotifications(locale, { page: 1, limit: 8 });
    if (sequence !== requestSequence.current) return;
    setLoading(false);
    if (!res.ok || !res.data) {
      setError(labels.error);
      return;
    }
    setItems(res.data.data);
    setHasLoaded(true);
  }, [locale, labels.error]);

  const { unreadCount, synced, refreshUnreadCount } = useNotificationStream({
    locale,
    userId,
    initialUnreadCount,
    onNewNotification: () => {
      if (open) {
        void loadRecent();
      }
    },
  });

  // Số chưa đọc tăng trong lúc đang xem trang (qua SSE) thì báo toast, kèm nút mở danh sách.
  // Lần đồng bộ đầu tiên sau khi tải trang chỉ ghi nhận, không báo.
  const previousUnread = useRef<number | null>(null);
  useEffect(() => {
    if (!synced) return;
    const previous = previousUnread.current;
    previousUnread.current = unreadCount;
    if (previous === null || unreadCount <= previous || open) return;
    toast(locale === 'vi' ? 'Bạn có thông báo mới' : 'You have a new notification', {
      action: {
        label: locale === 'vi' ? 'Xem' : 'View',
        onClick: () => setOpen(true),
      },
    });
  }, [unreadCount, synced, open, locale]);

  useEffect(() => {
    if (!open) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false);
    }
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [open]);

  function handleTogglePopover() {
    const nextOpen = !open;
    setOpen(nextOpen);
    if (nextOpen) {
      void loadRecent();
    }
  }

  async function handleSelectItem(item: NotificationItem) {
    setOpeningId(item.id);
    try {
      if (!item.readAt) {
        const res = await markNotificationReadAction(locale, item.id);
        if (res.ok) {
          void refreshUnreadCount();
          setItems((prev) =>
            prev.map((entry) =>
              entry.id === item.id ? { ...entry, readAt: new Date().toISOString() } : entry,
            ),
          );
        }
      }
      setOpen(false);
      startTransition(() => router.push(getNotificationHref(item, locale, role)));
    } finally {
      setOpeningId(null);
    }
  }

  async function handleMarkAllRead() {
    setBusyAll(true);
    try {
      const res = await markAllNotificationsReadAction(locale);
      if (res.ok) {
        const now = new Date().toISOString();
        void refreshUnreadCount();
        setItems((prev) => prev.map((entry) => ({ ...entry, readAt: entry.readAt ?? now })));
      }
    } finally {
      setBusyAll(false);
    }
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-label={labels.bellLabel}
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={handleTogglePopover}
        className="relative inline-flex items-center gap-1.5 rounded-lg border border-[#e1e9e5] bg-white px-2.5 py-2 text-sm text-[#172c29] hover:border-[#0f5d4e] hover:text-[#0f5d4e] focus-visible:ring-2 focus-visible:ring-[#2f8a74] focus-visible:outline-none"
      >
        <Bell className="h-4 w-4" aria-hidden="true" />
        {!compact && <span className="hidden sm:inline">{labels.bellLabel}</span>}
        {unreadCount > 0 && (
          <span
            aria-label={labels.unreadCount.replace('{count}', String(unreadCount))}
            className="inline-flex min-w-5 items-center justify-center rounded-full bg-[#0f5d4e] px-1.5 py-0.5 text-[11px] font-semibold text-white"
          >
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={labels.title}
          className="absolute right-0 z-50 mt-2 w-80 max-w-[90vw] rounded-xl border border-[#e1e9e5] bg-white text-[#172c29] shadow-xl sm:w-96"
        >
          <div className="flex items-center justify-between border-b border-[#e1e9e5] px-4 py-3">
            <h2 className="text-sm font-semibold text-[#172c29]">{labels.title}</h2>
            {unreadCount > 0 && (
              <button
                type="button"
                disabled={busyAll}
                onClick={handleMarkAllRead}
                className="text-xs font-semibold text-[#0f5d4e] hover:underline"
              >
                {busyAll && (
                  <Spinner
                    className="mr-1 text-[#0f5d4e]"
                    label={locale === 'vi' ? 'Đang xử lý' : 'Working'}
                  />
                )}
                {labels.markAllRead}
              </button>
            )}
          </div>

          <div className="max-h-96 overflow-y-auto p-2" aria-busy={loading || undefined}>
            {hasLoaded && error && (
              <p role="alert" className="p-2 text-xs text-[#a22e22]">
                {error}
              </p>
            )}
            {loading && !hasLoaded ? (
              <div className="space-y-2 p-2">
                <Skeleton className="h-14 w-full" />
                <Skeleton className="h-14 w-full" />
                <Skeleton className="h-14 w-full" />
              </div>
            ) : error && !hasLoaded ? (
              <div className="space-y-2 p-4 text-center">
                <p className="text-xs text-[#a22e22]">{error}</p>
                <Button variant="outline" size="sm" loading={loading} onClick={loadRecent}>
                  {labels.retry}
                </Button>
              </div>
            ) : items.length === 0 ? (
              <EmptyState title={labels.emptyTitle} className="border-0 p-6" />
            ) : (
              <ul className="divide-y divide-[#edf0ed]">
                {items.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => handleSelectItem(item)}
                      disabled={openingId !== null}
                      className={`w-full rounded-lg px-3 py-2.5 text-left transition hover:bg-[#fafaf7] ${
                        item.readAt ? 'opacity-75' : 'bg-[#ecf3ef]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <p className="text-xs font-semibold text-[#172c29]">{item.title}</p>
                          {openingId === item.id && (
                            <Spinner label={locale === 'vi' ? 'Đang mở' : 'Opening'} />
                          )}
                        </div>
                        {!item.readAt && (
                          <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#0f5d4e]" />
                        )}
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-xs text-[#62736f]">{item.body}</p>
                      <time
                        dateTime={item.createdAt}
                        title={new Date(item.createdAt).toLocaleString(
                          locale === 'vi' ? 'vi-VN' : 'en-GB',
                        )}
                        className="mt-1 block text-[11px] text-[#7a8a85]"
                      >
                        {formatRelativeTime(item.createdAt, locale)}
                      </time>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="border-t border-[#e1e9e5] px-4 py-2.5 text-center">
            <Link
              href={`/${locale}/notifications`}
              onClick={() => setOpen(false)}
              className="text-xs font-semibold text-[#0f5d4e] hover:underline"
            >
              {labels.viewAll}
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
