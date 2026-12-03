import { Role } from '@ltwnc/shared';

import {
  apiData,
  normalizeLocale,
  requireBackofficeUser,
} from '@/components/backoffice/api-client';
import { RecruiterDashboardClient } from '@/features/recruiter/dashboard/recruiter-dashboard-client';

import type { RecruiterCompany, RecruiterStats } from '@ltwnc/shared';


export default async function RecruiterDashboardPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale = normalizeLocale(rawLocale);
  const { token } = await requireBackofficeUser(locale, [Role.RECRUITER]);

  const [stats, company] = await Promise.all([
    apiData<RecruiterStats>('/recruiter/stats', { locale, token }),
    apiData<RecruiterCompany>('/recruiter/company', { locale, token }),
  ]);

  return <RecruiterDashboardClient locale={locale} stats={stats} company={company} />;
}
