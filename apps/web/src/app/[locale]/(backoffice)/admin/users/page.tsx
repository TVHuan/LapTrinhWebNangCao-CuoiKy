import type { Locale } from '@/lib/routes';
import { Role, USER_ROLES, UserStatus } from '@ltwnc/shared/client';

import {
  apiPage,
  normalizeLocale,
  requireBackofficeUser,
} from '@/components/backoffice/api-client';
import { AdminUsersClient } from '@/features/admin/components/admin-users-client';

import type { AdminUser, UserRole } from '@ltwnc/shared';

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  return {
    title: locale === 'en' ? 'Users' : 'Người dùng',
    robots: { index: false, follow: false },
  };
}

export default async function AdminUsersPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ page?: string; role?: string; status?: string; q?: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale = normalizeLocale(rawLocale);
  const query = await searchParams;
  const { user, token } = await requireBackofficeUser(locale, [Role.ADMIN]);

  const page = Math.max(1, Number(query.page ?? '1') || 1);
  const qs = new URLSearchParams({ page: String(page), limit: '20' });
  if (USER_ROLES.includes(query.role as UserRole)) {
    qs.set('role', query.role as string);
  }
  if (Object.values(UserStatus).includes(query.status as UserStatus)) {
    qs.set('status', query.status as string);
  }
  if (query.q?.trim()) {
    qs.set('q', query.q.trim());
  }

  const data = await apiPage<AdminUser>(`/admin/users?${qs.toString()}`, { locale, token });

  return <AdminUsersClient locale={locale} currentUserId={user.id} data={data} />;
}
