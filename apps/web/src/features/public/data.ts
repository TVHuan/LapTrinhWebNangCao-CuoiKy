import 'server-only';
import { cache } from 'react';
import { notFound } from 'next/navigation';
import type { PublicJobDetail, PublicCompanyDetail } from '@ltwnc/shared';
import { apiData } from '@/lib/api/server';
import { ApiRequestError } from '@/lib/api/errors';
import type { Locale } from '@/lib/routes';
export const getJob = cache(async (slug: string, locale: Locale) => {
  try {
    return await apiData<PublicJobDetail>(`/jobs/${encodeURIComponent(slug)}`, {
      locale,
      revalidate: 300,
      tags: ['jobs:list', 'companies:list'],
    });
  } catch (e) {
    if (e instanceof ApiRequestError && e.statusCode === 404) notFound();
    throw e;
  }
});
export const getCompany = cache(async (slug: string, locale: Locale) => {
  try {
    return await apiData<PublicCompanyDetail>(`/companies/${encodeURIComponent(slug)}`, {
      locale,
      revalidate: 300,
      tags: ['companies:list'],
    });
  } catch (e) {
    if (e instanceof ApiRequestError && e.statusCode === 404) notFound();
    throw e;
  }
});
