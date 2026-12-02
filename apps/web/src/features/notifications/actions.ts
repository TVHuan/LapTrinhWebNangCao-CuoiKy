'use server';

import {
  apiData,
  apiPage,
  assertBackofficeRole,
  toActionError,
} from '@/components/backoffice/api-client';

import type { ActionResult } from '@/components/backoffice/api-client';
import type {
  Locale,
  NotificationItem,
  Paginated,
  ReadAllResult,
  UnreadCount,
} from '@ltwnc/shared';

export async function fetchNotificationsAction(
  locale: Locale,
  params: { page?: number; limit?: number; unread?: boolean } = {},
): Promise<ActionResult<Paginated<NotificationItem>>> {
  try {
    const { token } = await assertBackofficeRole(locale);
    const qs = new URLSearchParams();
    if (params.page) qs.set('page', String(params.page));
    if (params.limit) qs.set('limit', String(params.limit));
    if (params.unread) qs.set('unread', 'true');
    const query = qs.toString();
    const data = await apiPage<NotificationItem>(
      `/me/notifications${query ? `?${query}` : ''}`,
      { locale, token },
    );
    return { ok: true, data };
  } catch (err) {
    return toActionError(err);
  }
}

export async function fetchUnreadCountAction(locale: Locale): Promise<ActionResult<UnreadCount>> {
  try {
    const { token } = await assertBackofficeRole(locale);
    const data = await apiData<UnreadCount>('/me/notifications/unread-count', { locale, token });
    return { ok: true, data };
  } catch (err) {
    return toActionError(err);
  }
}

export async function markNotificationReadAction(
  locale: Locale,
  id: string,
): Promise<ActionResult<NotificationItem>> {
  try {
    const { token } = await assertBackofficeRole(locale);
    const data = await apiData<NotificationItem>(`/me/notifications/${id}/read`, {
      method: 'PATCH',
      locale,
      token,
    });
    return { ok: true, data };
  } catch (err) {
    return toActionError(err);
  }
}

export async function markAllNotificationsReadAction(
  locale: Locale,
): Promise<ActionResult<ReadAllResult>> {
  try {
    const { token } = await assertBackofficeRole(locale);
    const data = await apiData<ReadAllResult>('/me/notifications/read-all', {
      method: 'POST',
      locale,
      token,
    });
    return { ok: true, data };
  } catch (err) {
    return toActionError(err);
  }
}
