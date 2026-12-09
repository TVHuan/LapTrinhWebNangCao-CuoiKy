import Link from 'next/link';
import { RevealGroup, RevealItem } from '@/components/motion/reveal';
import { Input } from '@/components/ui/input';
import { FilterForm } from '@/components/ui/filter-form';
import { FormSubmitButton } from '@/components/ui/form-submit-button';
import { Select } from '@/components/ui/select';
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
    getMeta(locale, ['industries', 'locations']),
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
          <FilterForm className="panel form-grid mb-7" action={`/${locale}/companies`}>
            <Input
              name="q"
              label={t.company}
              defaultValue={first(q.q)}
              placeholder={vi ? 'Tên công ty' : 'Company name'}
            />
            <Select
              name="locationId"
              label={t.location}
              placeholder={t.all}
              searchPlaceholder={vi ? 'Tìm địa điểm...' : 'Search locations...'}
              emptyLabel={vi ? 'Không tìm thấy địa điểm' : 'No locations found'}
              defaultValue={first(q.locationId) ?? ''}
              options={
                meta.status === 'fulfilled'
                  ? meta.value.locations.map((location) => ({
                      value: location.id,
                      label: location.name,
                    }))
                  : []
              }
            />
            <Select
              name="industryId"
              label={vi ? 'Lĩnh vực' : 'Industry'}
              placeholder={t.all}
              searchPlaceholder={vi ? 'Tìm lĩnh vực...' : 'Search industries...'}
              emptyLabel={vi ? 'Không tìm thấy lĩnh vực' : 'No industries found'}
              defaultValue={first(q.industryId) ?? ''}
              options={
                meta.status === 'fulfilled'
                  ? meta.value.industries.map((industry) => ({
                      value: industry.id,
                      label: industry.name,
                    }))
                  : []
              }
            />
            <div className="form-actions">
              <FormSubmitButton
                className="btn btn-primary"
                pendingLabel={locale === 'vi' ? 'Đang lọc...' : 'Filtering...'}
              >
                {t.filter}
              </FormSubmitButton>
              <Link className="text-link" href={`/${locale}/companies`}>
                {t.reset}
              </Link>
            </div>
          </FilterForm>
          <RevealGroup className="company-grid">
            {companies.status === 'rejected' ? (
              <DataError locale={locale} />
            ) : companies.value.data.length ? (
              companies.value.data.map((company) => (
                <RevealItem className="reveal-item" key={company.id}>
                  <CompanyCard company={company} locale={locale} />
                </RevealItem>
              ))
            ) : (
              <EmptyState locale={locale} />
            )}
          </RevealGroup>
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
