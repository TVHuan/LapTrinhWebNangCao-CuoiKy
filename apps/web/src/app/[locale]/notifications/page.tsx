import {
  apiPage,
  normalizeLocale,
  requireBackofficeUser,
} from '@/components/backoffice/api-client';
import { NotificationsPageClient } from '@/features/notifications/components/notifications-page-client';

import type { NotificationItem } from '@ltwnc/shared';


export default async function NotificationsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ page?: string; unread?: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale = normalizeLocale(rawLocale);
  const query = await searchParams;
  const { user, token } = await requireBackofficeUser(locale);

  const page = Math.max(1, Number(query.page ?? '1') || 1);
  const unreadOnly = query.unread === 'true';
  const qs = new URLSearchParams({ page: String(page), limit: '20' });
  if (unreadOnly) qs.set('unread', 'true');

  const data = await apiPage<NotificationItem>(`/me/notifications?${qs.toString()}`, {
    locale,
    token,
  });

  return (
    <NotificationsPageClient
      locale={locale}
      role={user.role}
      initialData={data}
      unreadOnly={unreadOnly}
    />
  );
}
