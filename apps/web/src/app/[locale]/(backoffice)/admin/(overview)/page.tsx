import type { Locale } from '@/lib/routes';
import { Role } from '@ltwnc/shared/client';

import {
  apiData,
  normalizeLocale,
  requireBackofficeUser,
} from '@/components/backoffice/api-client';
import { AdminDashboardClient } from '@/features/admin/components/admin-dashboard-client';

import type { AdminStats } from '@ltwnc/shared';

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  return {
    title: locale === 'en' ? 'Admin overview' : 'Tổng quan quản trị',
    robots: { index: false, follow: false },
  };
}

export default async function AdminDashboardPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ days?: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale = normalizeLocale(rawLocale);
  const query = await searchParams;
  const { token } = await requireBackofficeUser(locale, [Role.ADMIN]);

  const rawDays = Number(query.days ?? '30');
  const days =
    Number.isFinite(rawDays) && rawDays >= 1 && rawDays <= 365 ? Math.trunc(rawDays) : 30;

  const stats = await apiData<AdminStats>(`/admin/stats?days=${days}`, { locale, token });

  return <AdminDashboardClient locale={locale} stats={stats} />;
}
