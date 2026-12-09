import 'server-only';
import { cache } from 'react';
import { notFound } from 'next/navigation';
import type {
  PublicJobDetail,
  PublicCompanyDetail,
  PublicPageIdentity,
  PublicJobListItem,
} from '@ltwnc/shared';
import { apiData, apiPage } from '@/lib/api/server';
import { ApiRequestError } from '@/lib/api/errors';
import type { Locale } from '@/lib/routes';
// Không đọc headers() ở đây: đọc request header ép trang chi tiết render động, mất cache ISR.
// Proxy đã chặn slug sai/không tồn tại trước khi tới trang; tra cứu nhẹ này được cache cùng trang.
function identity(
  kind: 'jobs' | 'companies',
  slug: string,
  locale: Locale,
): Promise<PublicPageIdentity> {
  return apiData<PublicPageIdentity>(`/${kind}/${encodeURIComponent(slug)}/identity`, {
    locale,
    revalidate: 300,
    tags: ['catalogs', `${kind}:identity:${slug}`],
  });
}
export const getJob = cache(async (slug: string, locale: Locale) => {
  try {
    const page = await identity('jobs', slug, locale);
    const detail = await apiData<PublicJobDetail>(`/jobs/${encodeURIComponent(slug)}`, {
      locale,
      revalidate: 300,
      tags: [
        'catalogs',
        `job:${page.id}`,
        ...(page.companyId ? [`company:${page.companyId}`] : []),
      ],
    });
    // Time advances even while a public response is cached.
    return detail.expiresAt && Date.parse(detail.expiresAt) <= Date.now()
      ? { ...detail, isAcceptingApplications: false, seo: { ...detail.seo, indexable: false } }
      : detail;
  } catch (e) {
    if (e instanceof ApiRequestError && e.statusCode === 404) notFound();
    throw e;
  }
});
export const getCompany = cache(async (slug: string, locale: Locale) => {
  try {
    const page = await identity('companies', slug, locale);
    return await apiData<PublicCompanyDetail>(`/companies/${encodeURIComponent(slug)}`, {
      locale,
      revalidate: 300,
      tags: ['catalogs', `company:${page.id}`],
    });
  } catch (e) {
    if (e instanceof ApiRequestError && e.statusCode === 404) notFound();
    throw e;
  }
});

export const getCompanyJobs = cache(async (slug: string, locale: Locale, page: number) => {
  const company = await identity('companies', slug, locale);
  return apiPage<PublicJobListItem>(
    `/companies/${encodeURIComponent(slug)}/jobs?page=${page}&limit=12`,
    {
      locale,
      revalidate: 300,
      tags: ['catalogs', `company:${company.id}`],
    },
  );
});
