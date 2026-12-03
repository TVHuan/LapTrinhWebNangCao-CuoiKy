import Link from 'next/link';
import { publicCompaniesQuerySchema, type PublicCompanyListItem } from '@ltwnc/shared';
import { apiPage } from '@/lib/api/server';
import { getMeta } from '@/lib/api/meta';
import { CompanyCard, Pagination, EmptyState, DataError } from '@/features/public/components';
import { cleanQuery, first, queryString, type SearchQuery } from '@/features/public/query';
import { dictionary } from '@/i18n/config';
import type { Locale } from '@/lib/routes';
export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  return {
    title: dictionary(locale).companies,
    alternates: {
      canonical: `/${locale}/companies`,
      languages: { vi: '/vi/companies', en: '/en/companies' },
    },
  };
}
export default async function Companies({
  params,
  searchParams,
}: {
  params: Promise<{ locale: Locale }>;
  searchParams: Promise<SearchQuery>;
}) {
  const { locale } = await params,
    q = cleanQuery(await searchParams),
    t = dictionary(locale),
    vi = locale === 'vi';
  const parsed = publicCompaniesQuerySchema.safeParse(q);
  const [companies, meta] = await Promise.allSettled([
    parsed.success
      ? apiPage<PublicCompanyListItem>(
          `/companies?${queryString(q, ['q', 'locationId', 'industryId', 'page'])}&limit=12`,
          { locale },
        )
      : Promise.reject(new Error('Invalid filters')),
    getMeta(locale),
  ]);
  return (
    <>
      <section className="page-heading">
        <div className="container">
          <div className="breadcrumb">
            <Link href={`/${locale}`}>{t.home}</Link>
            <span>/</span>
            <span>{t.companies}</span>
          </div>
          <h1>{t.companies}</h1>
          <p>
            {vi
              ? 'Tìm hiểu những đội ngũ bạn muốn trở thành một phần.'
              : 'Discover the teams you could be part of.'}
          </p>
        </div>
      </section>
      <section className="section">
        <div className="container">
          <form className="panel form-grid mb-7" action={`/${locale}/companies`}>
            <label className="field">
              {t.company}
              <input
                name="q"
                defaultValue={first(q.q)}
                placeholder={vi ? 'Tên công ty' : 'Company name'}
              />
            </label>
            <label className="field">
              {t.location}
              <select name="locationId" defaultValue={first(q.locationId) ?? ''}>
                <option value="">{t.all}</option>
                {meta.status === 'fulfilled' &&
                  meta.value.locations.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name}
                    </option>
                  ))}
              </select>
            </label>
            <label className="field">
              {vi ? 'Lĩnh vực' : 'Industry'}
              <select name="industryId" defaultValue={first(q.industryId) ?? ''}>
                <option value="">{t.all}</option>
                {meta.status === 'fulfilled' &&
                  meta.value.industries.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name}
                    </option>
                  ))}
              </select>
            </label>
            <div className="form-actions">
              <button className="btn btn-primary">{t.filter}</button>
              <Link className="text-link" href={`/${locale}/companies`}>
                {t.reset}
              </Link>
            </div>
          </form>
          <div className="company-grid">
            {companies.status === 'rejected' ? (
              <DataError locale={locale} />
            ) : companies.value.data.length ? (
              companies.value.data.map((company) => (
                <CompanyCard company={company} locale={locale} key={company.id} />
              ))
            ) : (
              <EmptyState locale={locale} />
            )}
          </div>
          {companies.status === 'fulfilled' && (
            <Pagination
              meta={companies.value.meta}
              base={`/${locale}/companies`}
              query={q}
              locale={locale}
            />
          )}
        </div>
      </section>
    </>
  );
}
