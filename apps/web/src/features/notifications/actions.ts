'use server';

import {
  apiData,
  getServerToken,
  BackendApiError,
  toActionError,
} from '@/components/backoffice/api-client';

import type { ActionResult } from '@/components/backoffice/api-client';
import type { Locale, NotificationItem, ReadAllResult } from '@ltwnc/shared';

export async function markNotificationReadAction(
  locale: Locale,
  id: string,
): Promise<ActionResult<NotificationItem>> {
  try {
    const token = await getServerToken();
    if (!token)
      throw new BackendApiError({
        statusCode: 401,
        code: 'AUTH_TOKEN_INVALID',
        message: 'Authentication required',
      });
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
    const token = await getServerToken();
    if (!token)
      throw new BackendApiError({
        statusCode: 401,
        code: 'AUTH_TOKEN_INVALID',
        message: 'Authentication required',
      });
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
