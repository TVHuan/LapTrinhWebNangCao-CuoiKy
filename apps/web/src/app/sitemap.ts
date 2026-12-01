import type { MetadataRoute } from 'next';
import type { SitemapEntry } from '@ltwnc/shared';
import { apiData } from '@/lib/api/server';
import { appUrl } from '@/lib/seo';
export const dynamic = 'force-dynamic';
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = appUrl();
  const entries = await apiData<SitemapEntry[]>('/seo/sitemap', {
    revalidate: 300,
    tags: ['sitemap'],
  });
  const staticPages = ['vi', 'en'].flatMap((locale) =>
    ['', '/jobs', '/companies'].map((path) => ({
      url: `${base}/${locale}${path}`,
      alternates: { languages: { vi: `${base}/vi${path}`, en: `${base}/en${path}` } },
    })),
  );
  return [
    ...staticPages,
    ...entries.flatMap((e) =>
      e.alternates.map((a) => ({
        url: `${base}/${a.locale}/${e.type === 'job' ? 'jobs' : 'companies'}/${a.slug}`,
        lastModified: e.updatedAt,
        alternates: {
          languages: Object.fromEntries(
            e.alternates.map((x) => [
              x.locale,
              `${base}/${x.locale}/${e.type === 'job' ? 'jobs' : 'companies'}/${x.slug}`,
            ]),
          ),
        },
      })),
    ),
  ];
}
