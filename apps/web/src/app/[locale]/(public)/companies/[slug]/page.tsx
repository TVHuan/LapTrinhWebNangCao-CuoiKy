import Link from 'next/link';
import { safeExternalUrl } from '@/lib/urls';
import { permanentRedirect } from 'next/navigation';
import { getCompany, getCompanyJobs } from '@/features/public/data';
import { buildOrganizationJsonLd, plainExcerpt, seoAlternates } from '@/lib/seo';
import { serializeJsonLd } from '@ltwnc/shared/client';
import { CompanyLogo, JobCard, Pagination, EmptyState } from '@/features/public/components';
import { first, type SearchQuery } from '@/features/public/query';
import { dictionary } from '@/i18n/config';
import type { Locale } from '@/lib/routes';
type Props = {
  params: Promise<{ locale: Locale; slug: string }>;
  searchParams: Promise<SearchQuery>;
};
export async function generateMetadata({ params }: Props) {
  const { locale, slug } = await params,
    c = await getCompany(slug, locale);
  const description = plainExcerpt(c.description);
  return {
    title: c.name,
    description,
    openGraph: { title: c.name, description },
    alternates: seoAlternates('companies', locale, c.canonicalSlug, c.alternates),
  };
}
export default async function Company({ params, searchParams }: Props) {
  const { locale, slug } = await params,
    q = await searchParams,
    t = dictionary(locale);
  const page = Math.max(1, Number(first(q.page)) || 1);
  const [c, jobs] = await Promise.all([
    getCompany(slug, locale),
    getCompanyJobs(slug, locale, page),
  ]);
  if (slug !== c.canonicalSlug) permanentRedirect(`/${locale}/companies/${c.canonicalSlug}`);
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(buildOrganizationJsonLd(c, locale)) }}
      />
      <section className="page-heading">
        <div className="container">
          <div className="breadcrumb">
            <Link href={`/${locale}/companies`}>{t.companies}</Link>
            <span>/</span>
            <span>{c.name}</span>
          </div>
          <div className="detail-title">
            <CompanyLogo name={c.name} url={c.logoUrl} />
            <div>
              <h1>{c.name}</h1>
              <p>
                {c.industry?.name} · {c.location?.name}
              </p>
            </div>
          </div>
          <div className="tags">
            {c.alternates
              .filter((a) => a.locale !== locale)
              .map((a) => (
                <Link key={a.locale} href={`/${a.locale}/companies/${a.slug}`}>
                  {a.locale === 'en' ? 'English' : 'Tiếng Việt'}
                </Link>
              ))}
          </div>
        </div>
      </section>
      <section className="section">
        <div className="container detail-grid">
          <div>
            <section className="panel">
              <h2>{locale === 'vi' ? 'Về công ty' : 'About the company'}</h2>
              <div
                className="prose"
                dangerouslySetInnerHTML={{ __html: c.descriptionHtml ?? '' }}
              />
            </section>
            <section className="mt-8">
              <h2 className="mb-6">{locale === 'vi' ? 'Cơ hội đang mở' : 'Open opportunities'}</h2>
              <div
                className="grid-jobs"
                style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(min(280px,100%),1fr))' }}
              >
                {jobs.data.length ? (
                  jobs.data.map((job) => <JobCard job={job} locale={locale} key={job.id} />)
                ) : (
                  <EmptyState locale={locale} />
                )}
              </div>
              <Pagination
                meta={jobs.meta}
                base={`/${locale}/companies/${slug}`}
                query={q}
                locale={locale}
              />
            </section>
          </div>
          <aside className="panel">
            <h2>{locale === 'vi' ? 'Thông tin công ty' : 'Company information'}</h2>
            <div className="detail-row">
              <span>{t.location}</span>
              <strong>{c.location?.name ?? '—'}</strong>
            </div>
            <div className="detail-row">
              <span>{locale === 'vi' ? 'Quy mô' : 'Team size'}</span>
              <strong>{c.size ?? '—'}</strong>
            </div>
            <p className="text-sm mt-4">{c.address}</p>
            {safeExternalUrl(c.website) && (
              <a
                className="btn btn-outline mt-5"
                href={safeExternalUrl(c.website)}
                target="_blank"
                rel="noopener noreferrer"
              >
                Website ↗
              </a>
            )}
          </aside>
        </div>
      </section>
    </>
  );
}
