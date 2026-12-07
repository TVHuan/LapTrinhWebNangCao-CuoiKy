'use client';
import type { Locale, NotificationItem, Paginated, UnreadCount } from '@ltwnc/shared';
import type { ActionResult } from '@/components/backoffice/api-client';

async function read<T>(
  path: string,
  locale: Locale,
  signal?: AbortSignal,
): Promise<ActionResult<T>> {
  try {
    const response = await fetch(
      `/api/notifications${path}${path.includes('?') ? '&' : '?'}lang=${locale}`,
      {
        cache: 'no-store',
        signal: signal ?? AbortSignal.timeout(15_000),
      },
    );
    if (!response.ok) return { ok: false };
    return { ok: true, data: (await response.json()) as T };
  } catch {
    return { ok: false };
  }
}
export function fetchUnreadCount(locale: Locale) {
  return read<UnreadCount>('/unread-count', locale);
}
export function fetchNotifications(
  locale: Locale,
  params: { page?: number; limit?: number; unread?: boolean } = {},
  signal?: AbortSignal,
) {
  const qs = new URLSearchParams();
  if (params.page) qs.set('page', String(params.page));
  if (params.limit) qs.set('limit', String(params.limit));
  if (params.unread) qs.set('unread', 'true');
  return read<Paginated<NotificationItem>>(`?${qs}`, locale, signal);
}
