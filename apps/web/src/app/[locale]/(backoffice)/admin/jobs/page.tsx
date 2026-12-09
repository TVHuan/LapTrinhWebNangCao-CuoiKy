import type { Locale } from '@/lib/routes';
import { JobStatus, Role } from '@ltwnc/shared/client';

import {
  apiPage,
  normalizeLocale,
  requireBackofficeUser,
} from '@/components/backoffice/api-client';
import { AdminJobsClient } from '@/features/admin/components/admin-jobs-client';

import type { AdminJob } from '@ltwnc/shared';

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  return {
    title: locale === 'en' ? 'Job moderation' : 'Kiểm duyệt tin tuyển dụng',
    robots: { index: false, follow: false },
  };
}

export default async function AdminJobsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ page?: string; status?: string; hidden?: string; q?: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale = normalizeLocale(rawLocale);
  const query = await searchParams;
  const { token } = await requireBackofficeUser(locale, [Role.ADMIN]);

  const page = Math.max(1, Number(query.page ?? '1') || 1);
  const qs = new URLSearchParams({ page: String(page), limit: '20' });
  if (Object.values(JobStatus).includes(query.status as JobStatus)) {
    qs.set('status', query.status as string);
  }
  if (query.hidden === 'true' || query.hidden === 'false') {
    qs.set('hidden', query.hidden);
  }
  if (query.q?.trim()) {
    qs.set('q', query.q.trim());
  }

  const data = await apiPage<AdminJob>(`/admin/jobs?${qs.toString()}`, { locale, token });

  return <AdminJobsClient locale={locale} data={data} />;
}
