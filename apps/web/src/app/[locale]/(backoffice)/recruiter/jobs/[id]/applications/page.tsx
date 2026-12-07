import { ApplicationStatus, Role } from '@ltwnc/shared/client';

import {
  apiData,
  apiPage,
  normalizeLocale,
  requireBackofficeUser,
} from '@/components/backoffice/api-client';
import { JobApplicationsClient } from '@/features/recruiter/applications/job-applications-client';

import type { RecruiterApplicationListItem, RecruiterJob } from '@ltwnc/shared';

export default async function RecruiterJobApplicationsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; id: string }>;
  searchParams: Promise<{ page?: string; status?: string }>;
}) {
  const { locale: rawLocale, id } = await params;
  const locale = normalizeLocale(rawLocale);
  const query = await searchParams;
  const { token } = await requireBackofficeUser(locale, [Role.RECRUITER]);

  const page = Math.max(1, Number(query.page ?? '1') || 1);
  const status = Object.values(ApplicationStatus).includes(query.status as ApplicationStatus)
    ? (query.status as ApplicationStatus)
    : undefined;

  const qs = new URLSearchParams({ page: String(page), limit: '20' });
  if (status) qs.set('status', status);

  const [job, applications] = await Promise.all([
    apiData<RecruiterJob>(`/recruiter/jobs/${id}`, { locale, token }),
    apiPage<RecruiterApplicationListItem>(`/recruiter/jobs/${id}/applications?${qs.toString()}`, {
      locale,
      token,
    }),
  ]);

  return (
    <JobApplicationsClient
      locale={locale}
      jobTitle={job.translations.vi.title}
      data={applications}
      activeStatus={status}
    />
  );
}
