import { JobStatus, Role } from '@ltwnc/shared/client';

import {
  apiPage,
  normalizeLocale,
  requireBackofficeUser,
} from '@/components/backoffice/api-client';
import { JobsListClient } from '@/features/recruiter/jobs/jobs-list-client';

import type { RecruiterJobListItem } from '@ltwnc/shared';

export default async function RecruiterJobsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ page?: string; status?: string; q?: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale = normalizeLocale(rawLocale);
  const query = await searchParams;
  const { token } = await requireBackofficeUser(locale, [Role.RECRUITER]);

  const page = Math.max(1, Number(query.page ?? '1') || 1);
  const status = Object.values(JobStatus).includes(query.status as JobStatus)
    ? (query.status as JobStatus)
    : undefined;

  const qs = new URLSearchParams({ page: String(page), limit: '20' });
  if (status) qs.set('status', status);
  if (query.q?.trim()) qs.set('q', query.q.trim());

  const data = await apiPage<RecruiterJobListItem>(`/recruiter/jobs?${qs.toString()}`, {
    locale,
    token,
  });

  return <JobsListClient locale={locale} data={data} activeStatus={status} />;
}
