import { ApplicationStatus, Role } from '@ltwnc/shared/client';

import {
  apiPage,
  normalizeLocale,
  requireBackofficeUser,
} from '@/components/backoffice/api-client';
import { JobApplicationsClient } from '@/features/recruiter/applications/job-applications-client';

import type { RecruiterCompanyApplicationListItem, RecruiterJobListItem } from '@ltwnc/shared';
import type { Metadata } from 'next';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const locale = normalizeLocale((await params).locale);
  return { title: locale === 'vi' ? 'Đơn ứng tuyển' : 'Applications' };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Mọi đơn nộp vào các tin của công ty; lọc theo tin, trạng thái, tên/email ứng viên. */
export default async function RecruiterApplicationsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ page?: string; status?: string; jobId?: string; keyword?: string }>;
}) {
  const locale = normalizeLocale((await params).locale);
  const query = await searchParams;
  const { token } = await requireBackofficeUser(locale, [Role.RECRUITER]);

  const page = Math.max(1, Number(query.page ?? '1') || 1);
  const status = Object.values(ApplicationStatus).includes(query.status as ApplicationStatus)
    ? (query.status as ApplicationStatus)
    : undefined;
  const jobId = query.jobId && UUID.test(query.jobId) ? query.jobId : undefined;
  const keyword = query.keyword?.trim().slice(0, 100) || undefined;

  const qs = new URLSearchParams({ page: String(page), limit: '20' });
  if (status) qs.set('status', status);
  if (jobId) qs.set('jobId', jobId);
  if (keyword) qs.set('keyword', keyword);

  const [applications, jobs] = await Promise.all([
    apiPage<RecruiterCompanyApplicationListItem>(`/recruiter/applications?${qs.toString()}`, {
      locale,
      token,
    }),
    apiPage<RecruiterJobListItem>('/recruiter/jobs?limit=50', { locale, token }),
  ]);

  return (
    <JobApplicationsClient
      locale={locale}
      data={applications}
      activeStatus={status}
      companyWide={{
        jobs: jobs.data.map((job) => ({ value: job.id, label: job.title })),
        activeJobId: jobId,
        keyword,
      }}
    />
  );
}
