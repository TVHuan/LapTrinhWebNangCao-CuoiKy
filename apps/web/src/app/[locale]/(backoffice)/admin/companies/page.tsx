import type { Locale } from '@/lib/routes';
import { CompanyStatus, Role } from '@ltwnc/shared/client';

import {
  apiPage,
  normalizeLocale,
  requireBackofficeUser,
} from '@/components/backoffice/api-client';
import { AdminCompaniesClient } from '@/features/admin/components/admin-companies-client';

import type { AdminCompany } from '@ltwnc/shared';

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  return {
    title: locale === 'en' ? 'Company review' : 'Duyệt công ty',
    robots: { index: false, follow: false },
  };
}

export default async function AdminCompaniesPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ page?: string; status?: string; q?: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale = normalizeLocale(rawLocale);
  const query = await searchParams;
  const { token } = await requireBackofficeUser(locale, [Role.ADMIN]);

  const page = Math.max(1, Number(query.page ?? '1') || 1);
  const qs = new URLSearchParams({ page: String(page), limit: '20' });
  if (Object.values(CompanyStatus).includes(query.status as CompanyStatus)) {
    qs.set('status', query.status as string);
  }
  if (query.q?.trim()) {
    qs.set('q', query.q.trim());
  }

  const data = await apiPage<AdminCompany>(`/admin/companies?${qs.toString()}`, { locale, token });

  return <AdminCompaniesClient locale={locale} data={data} />;
}
