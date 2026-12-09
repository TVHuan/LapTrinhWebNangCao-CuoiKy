'use client';

import { Bell, CheckCheck } from 'lucide-react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useState, useTransition, useEffect, useRef } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Pagination } from '@/components/ui/pagination';
import { Spinner } from '@/components/ui/spinner';
import enNotifications from '@/messages/en/notifications.json';
import enUi from '@/messages/en/ui.json';
import viNotifications from '@/messages/vi/notifications.json';
import viUi from '@/messages/vi/ui.json';

import { markAllNotificationsReadAction, markNotificationReadAction } from '../actions';
import { fetchNotifications } from '../client';
import { getNotificationHref } from '../notification-link';
import { useNotificationStream } from '../use-notification-stream';

import type { Locale, NotificationItem, Paginated, UserRole } from '@ltwnc/shared';
import { formatDateTime } from '@/lib/format-date';

export interface NotificationsPageClientProps {
  locale: Locale;
  userId?: string;
  role: UserRole;
  initialData: Paginated<NotificationItem>;
  unreadOnly: boolean;
}

export function NotificationsPageClient({
  locale,
  userId,
  role,
  initialData,
  unreadOnly,
}: NotificationsPageClientProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const labels = locale === 'en' ? enNotifications : viNotifications;
  const ui = locale === 'en' ? enUi : viUi;

  const [items, setItems] = useState(initialData.data);
  const [serverData, setServerData] = useState(initialData);
  const [data, setData] = useState(initialData);
  const requestSequence = useRef(0);
  const pendingReload = useRef<{ promise: Promise<void>; dirty: boolean } | null>(null);
  const pendingMutation = useRef<{ dirty: boolean } | null>(null);
  if (serverData !== initialData) {
    setServerData(initialData);
    setData(initialData);
    setItems(initialData.data);
  }
  useEffect(() => {
    requestSequence.current += 1;
    pendingReload.current = null;
    pendingMutation.current = null;
    return () => {
      requestSequence.current += 1;
      pendingReload.current = null;
      pendingMutation.current = null;
    };
  }, [initialData, locale, userId, unreadOnly]);
  async function reloadList(invalidate = false): Promise<void> {
    if (pendingReload.current) {
      // A newer stream event may describe a commit after this request started.
      // Queue one follow-up read instead of issuing overlapping requests.
      if (invalidate) pendingReload.current.dirty = true;
      return pendingReload.current.promise;
    }
    const sequence = ++requestSequence.current;
    const pending = { promise: Promise.resolve(), dirty: false };
    pendingReload.current = pending;
    pending.promise = (async () => {
      try {
        do {
          pending.dirty = false;
          const res = await fetchNotifications(locale, {
            page: data.meta.page,
            limit: data.meta.limit,
            unread: unreadOnly,
          });
          if (sequence !== requestSequence.current) return;
          if (res.ok && res.data) {
            setData(res.data);
            setItems(res.data.data);
          }
        } while (pending.dirty && !pendingMutation.current);
      } finally {
        if (pendingReload.current === pending) pendingReload.current = null;
      }
    })();
    return pending.promise;
  }
  const [busyAll, setBusyAll] = useState(false);
  const [openingId, setOpeningId] = useState<string | null>(null);
  const [isNavigating, startTransition] = useTransition();

  const { unreadCount, refreshUnreadCount, connectionState } = useNotificationStream({
    locale,
    userId,
    onNewNotification: () => {
      if (pendingMutation.current) {
        pendingMutation.current.dirty = true;
        return;
      }
      void reloadList(true);
    },
  });

  function setFilter(nextUnread: boolean) {
    if (nextUnread === unreadOnly) return;
    const params = new URLSearchParams(searchParams.toString());
    params.delete('page');
    if (nextUnread) {
      params.set('unread', 'true');
    } else {
      params.delete('unread');
    }
    const qs = params.toString();
    startTransition(() => router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
  }

  function setPage(nextPage: number) {
    if (nextPage === data.meta.page) return;
    const params = new URLSearchParams(searchParams.toString());
    params.set('page', String(nextPage));
    startTransition(() => router.push(`${pathname}?${params.toString()}`, { scroll: false }));
  }

  async function handleOpenNotification(item: NotificationItem) {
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
      startTransition(() => router.push(getNotificationHref(item, locale, role)));
    } finally {
      setOpeningId(null);
    }
  }

  async function handleMarkAllRead() {
    setBusyAll(true);
    const mutation = { dirty: false };
    pendingMutation.current = mutation;
    try {
      const res = await markAllNotificationsReadAction(locale);
      if (pendingMutation.current !== mutation) return;
      if (res.ok) {
        const now = new Date().toISOString();
        setItems((prev) => prev.map((entry) => ({ ...entry, readAt: entry.readAt ?? now })));
        await refreshUnreadCount();
        if (pendingMutation.current !== mutation) return;
        // Reconcile once after the write commits, covering its SSE echo and lost
        // events alike. An older in-flight read needs a follow-up, never overlap.
        pendingMutation.current = null;
        await reloadList(true);
      }
    } finally {
      if (pendingMutation.current === mutation) {
        pendingMutation.current = null;
        if (mutation.dirty) void reloadList(true);
      }
      setBusyAll(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4 sm:p-6" aria-busy={isNavigating || undefined}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#ecf3ef] text-[#0f5d4e]">
            <Bell className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-bold tracking-tight text-[#172c29]">{labels.title}</h1>
              <Badge tone={connectionState === 'live' ? 'success' : 'neutral'}>
                {connectionState === 'polling'
                  ? labels.polling
                  : connectionState === 'reconnecting'
                    ? labels.reconnecting
                    : connectionState === 'connecting'
                      ? labels.connecting
                      : labels.live}
              </Badge>
              {unreadCount > 0 && (
                <Badge tone="info">
                  {labels.unreadCount.replace('{count}', String(unreadCount))}
                </Badge>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-[#e1e9e5] bg-[#f7faf8] p-1">
            <Button
              variant={unreadOnly ? 'ghost' : 'primary'}
              size="sm"
              onClick={() => setFilter(false)}
            >
              {labels.filterAll}
            </Button>
            <Button
              variant={unreadOnly ? 'primary' : 'ghost'}
              size="sm"
              onClick={() => setFilter(true)}
            >
              {labels.filterUnread}
            </Button>
          </div>
          <Button
            variant="outline"
            size="sm"
            loading={busyAll}
            disabled={unreadCount === 0}
            onClick={handleMarkAllRead}
          >
            <CheckCheck className="h-4 w-4" />
            {labels.markAllRead}
          </Button>
        </div>
      </div>

      {items.length === 0 ? (
        <EmptyState title={labels.emptyTitle} description={labels.emptyDescription} />
      ) : (
        <ul className="divide-y divide-[#e1e9e5] overflow-hidden rounded-2xl border border-[#e1e9e5] bg-white shadow-xs">
          {items.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => handleOpenNotification(item)}
                disabled={openingId !== null}
                className={`flex w-full items-start justify-between gap-4 p-4 text-left transition hover:bg-[#fafaf7] ${
                  !item.readAt ? 'bg-[#ecf3ef]' : ''
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-[#172c29]">{item.title}</span>
                    {openingId === item.id && (
                      <Spinner
                        className="text-[#0f5d4e]"
                        label={locale === 'vi' ? 'Đang mở' : 'Opening'}
                      />
                    )}
                    {!item.readAt && <span className="h-2 w-2 rounded-full bg-[#0f5d4e]" />}
                  </div>
                  <p className="text-sm text-[#62736f]">{item.body}</p>
                </div>
                <time className="shrink-0 text-xs text-[#62736f]">
                  {formatDateTime(item.createdAt, locale)}
                </time>
              </button>
            </li>
          ))}
        </ul>
      )}

      <Pagination
        page={data.meta.page}
        limit={data.meta.limit}
        totalPages={data.meta.totalPages}
        onPageChange={setPage}
        labels={{
          previous: ui.previous,
          next: ui.next,
          page: (p, total) =>
            ui.pageOf.replace('{page}', String(p)).replace('{total}', String(total)),
        }}
      />
    </div>
  );
}
