import Link from 'next/link';
import { ListFilter, MapPin, RotateCcw, Search } from 'lucide-react';
import { RevealGroup, RevealItem } from '@/components/motion/reveal';
import { buttonVariants } from '@/components/ui/button';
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
          <FilterForm className="mb-8 space-y-2.5" action={`/${locale}/companies`}>
            <div className="flex flex-col gap-2 rounded-2xl border border-[#d8e4dd] bg-white p-2 shadow-[0_8px_28px_rgba(15,36,44,0.06)] transition-colors focus-within:border-[#087f6b] md:flex-row md:items-center md:rounded-full md:p-1.5">
              <div className="relative shrink-0 md:w-[220px]">
                <ListFilter
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-3.5 z-10 h-4 w-4 -translate-y-1/2 text-[#087f6b]"
                />
                <Select
                  name="industryId"
                  ariaLabel={vi ? 'Lĩnh vực' : 'Industry'}
                  placeholder={vi ? 'Tất cả lĩnh vực' : 'All industries'}
                  searchPlaceholder={vi ? 'Tìm lĩnh vực...' : 'Search industries...'}
                  emptyLabel={vi ? 'Không tìm thấy lĩnh vực' : 'No industries found'}
                  defaultValue={first(q.industryId) ?? ''}
                  containerClassName="space-y-0"
                  className="h-10 rounded-xl border-0 bg-[#f6f9f7] pr-3 pl-9 font-medium shadow-none hover:bg-[#edf5ef] md:rounded-full"
                  options={
                    meta.status === 'fulfilled'
                      ? meta.value.industries.map((industry) => ({
                          value: industry.id,
                          label: industry.name,
                        }))
                      : []
                  }
                />
              </div>

              <div className="hidden h-7 w-px shrink-0 bg-[#e1e9e5] md:block" />

              <div className="min-w-0 flex-1">
                <label className="sr-only" htmlFor="companies-search-q">
                  {t.company}
                </label>
                <input
                  id="companies-search-q"
                  name="q"
                  defaultValue={first(q.q)}
                  maxLength={100}
                  placeholder={vi ? 'Nhập tên công ty muốn tìm...' : 'Search company name...'}
                  className="h-10 w-full bg-transparent px-3 text-sm text-[#172c29] placeholder:text-[#62736f] focus:outline-none"
                />
              </div>

              <div className="hidden h-7 w-px shrink-0 bg-[#e1e9e5] md:block" />

              <div className="relative shrink-0 md:w-[200px]">
                <MapPin
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-3.5 z-10 h-4 w-4 -translate-y-1/2 text-[#62736f]"
                />
                <Select
                  name="locationId"
                  ariaLabel={t.location}
                  placeholder={t.location}
                  searchPlaceholder={vi ? 'Tìm địa điểm...' : 'Search locations...'}
                  emptyLabel={vi ? 'Không tìm thấy địa điểm' : 'No locations found'}
                  defaultValue={first(q.locationId) ?? ''}
                  containerClassName="space-y-0"
                  className="h-10 rounded-xl border-0 bg-transparent pr-3 pl-9 font-medium shadow-none hover:bg-[#f6f9f7] md:rounded-full"
                  options={
                    meta.status === 'fulfilled'
                      ? meta.value.locations.map((location) => ({
                          value: location.id,
                          label: location.name,
                        }))
                      : []
                  }
                />
              </div>
              <FormSubmitButton
                className={buttonVariants({
                  variant: 'primary',
                  size: 'md',
                  className: 'h-10 shrink-0 rounded-xl px-6 md:rounded-full',
                })}
                pendingLabel={locale === 'vi' ? 'Đang lọc...' : 'Filtering...'}
              >
                <Search size={16} />
                {vi ? 'Tìm kiếm' : 'Search'}
              </FormSubmitButton>
            </div>
            {(first(q.q) || first(q.locationId) || first(q.industryId)) && (
              <div className="flex justify-end px-2">
                <Link
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#52675c] transition hover:text-[#087f6b]"
                  href={`/${locale}/companies`}
                >
                  <RotateCcw size={13} />
                  {t.reset}
                </Link>
              </div>
            )}
          </FilterForm>
          {/* Thẻ công ty dùng h3: cần h2 phía trên để thứ tự tiêu đề không nhảy từ h1 xuống h3. */}
          <h2 className="sr-only">{vi ? 'Danh sách công ty' : 'Company list'}</h2>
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
