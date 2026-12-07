'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useState, useTransition } from 'react';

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
import { getNotificationHref } from '../notification-link';
import { useNotificationStream } from '../use-notification-stream';

import type { Locale, NotificationItem, Paginated, UserRole } from '@ltwnc/shared';

export interface NotificationsPageClientProps {
  locale: Locale;
  role: UserRole;
  initialData: Paginated<NotificationItem>;
  unreadOnly: boolean;
}

export function NotificationsPageClient({
  locale,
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
  const [busyAll, setBusyAll] = useState(false);
  const [openingId, setOpeningId] = useState<string | null>(null);
  const [isNavigating, startTransition] = useTransition();

  const { unreadCount, setUnreadCount, connectionState } = useNotificationStream({
    locale,
    onNewNotification: () => {
      router.refresh();
    },
  });

  function setFilter(nextUnread: boolean) {
    const params = new URLSearchParams(searchParams.toString());
    params.delete('page');
    if (nextUnread) {
      params.set('unread', 'true');
    } else {
      params.delete('unread');
    }
    const qs = params.toString();
    startTransition(() => router.push(qs ? `${pathname}?${qs}` : pathname));
  }

  function setPage(nextPage: number) {
    const params = new URLSearchParams(searchParams.toString());
    params.set('page', String(nextPage));
    startTransition(() => router.push(`${pathname}?${params.toString()}`));
  }

  async function handleOpenNotification(item: NotificationItem) {
    setOpeningId(item.id);
    try {
      if (!item.readAt) {
        const res = await markNotificationReadAction(locale, item.id);
        if (res.ok) {
          setUnreadCount((prev) => Math.max(0, prev - 1));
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
    const res = await markAllNotificationsReadAction(locale);
    setBusyAll(false);
    if (res.ok) {
      const now = new Date().toISOString();
      setUnreadCount(0);
      setItems((prev) => prev.map((entry) => ({ ...entry, readAt: entry.readAt ?? now })));
      router.refresh();
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold">{labels.title}</h1>
          {isNavigating && (
            <Spinner className="text-[#087f6b]" label={locale === 'vi' ? 'Đang tải' : 'Loading'} />
          )}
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
            <Badge tone="info">{labels.unreadCount.replace('{count}', String(unreadCount))}</Badge>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            variant={unreadOnly ? 'outline' : 'primary'}
            size="sm"
            loading={isNavigating}
            onClick={() => setFilter(false)}
          >
            {labels.filterAll}
          </Button>
          <Button
            variant={unreadOnly ? 'primary' : 'outline'}
            size="sm"
            loading={isNavigating}
            onClick={() => setFilter(true)}
          >
            {labels.filterUnread}
          </Button>
          <Button
            variant="outline"
            size="sm"
            loading={busyAll}
            disabled={unreadCount === 0}
            onClick={handleMarkAllRead}
          >
            {labels.markAllRead}
          </Button>
        </div>
      </div>

      {items.length === 0 ? (
        <EmptyState title={labels.emptyTitle} description={labels.emptyDescription} />
      ) : (
        <ul className="divide-y divide-[#e1e9e5] rounded-xl border border-[#e1e9e5] bg-white">
          {items.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => handleOpenNotification(item)}
                disabled={openingId !== null}
                className={`flex w-full items-start justify-between gap-4 p-4 text-left transition hover:bg-[#fbfcfb] ${
                  !item.readAt ? 'bg-[#edf7f3]' : ''
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-[#172c29]">{item.title}</span>
                    {openingId === item.id && (
                      <Spinner
                        className="text-[#087f6b]"
                        label={locale === 'vi' ? 'Đang mở' : 'Opening'}
                      />
                    )}
                    {!item.readAt && <span className="h-2 w-2 rounded-full bg-[#087f6b]" />}
                  </div>
                  <p className="text-sm text-[#62736f]">{item.body}</p>
                </div>
                <time className="shrink-0 text-xs text-[#62736f]">
                  {new Date(item.createdAt).toLocaleString(locale === 'en' ? 'en-US' : 'vi-VN')}
                </time>
              </button>
            </li>
          ))}
        </ul>
      )}

      <Pagination
        page={initialData.meta.page}
        limit={initialData.meta.limit}
        totalPages={initialData.meta.totalPages}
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
