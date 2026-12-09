import type { Locale } from '@/lib/routes';
import { Role } from '@ltwnc/shared/client';

import {
  apiData,
  normalizeLocale,
  requireBackofficeUser,
} from '@/components/backoffice/api-client';
import { RecruiterDashboardClient } from '@/features/recruiter/dashboard/recruiter-dashboard-client';

import type { RecruiterCompany, RecruiterStats } from '@ltwnc/shared';

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  return {
    title: locale === 'en' ? 'Recruiter overview' : 'Tổng quan tuyển dụng',
    robots: { index: false, follow: false },
  };
}

export default async function RecruiterDashboardPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale = normalizeLocale(rawLocale);
  const { token } = await requireBackofficeUser(locale, [Role.RECRUITER]);

  const page = Math.max(1, Number((await searchParams).page) || 1);
  const [stats, company] = await Promise.all([
    apiData<RecruiterStats>(`/recruiter/stats?page=${page}&limit=20`, { locale, token }),
    apiData<RecruiterCompany>('/recruiter/company', { locale, token }),
  ]);

  return <RecruiterDashboardClient locale={locale} stats={stats} company={company} />;
}
