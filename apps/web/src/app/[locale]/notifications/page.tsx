import {
  apiPage,
  normalizeLocale,
  requireBackofficeUser,
} from '@/components/backoffice/api-client';
import Link from 'next/link';

import { SiteHeader } from '@/components/layouts/public/site-header';
import { NotificationsPageClient } from '@/features/notifications/components/notifications-page-client';
import { roleHome } from '@/lib/routes';

import type { NotificationItem } from '@ltwnc/shared';

export const metadata = { robots: { index: false, follow: false } };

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
    <>
      <SiteHeader
        locale={locale}
        user={{ id: user.id, name: user.name, role: user.role, avatarUrl: user.avatarUrl ?? null }}
      />
      <main id="main-content" className="container section">
        <Link className="text-link mb-6" href={roleHome(user.role, locale)}>
          ← {locale === 'vi' ? 'Quay lại tổng quan' : 'Back to overview'}
        </Link>
        <NotificationsPageClient
          userId={user.id}
          locale={locale}
          role={user.role}
          initialData={data}
          unreadOnly={unreadOnly}
        />
      </main>
    </>
  );
}
