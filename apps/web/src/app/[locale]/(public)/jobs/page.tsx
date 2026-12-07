import Link from 'next/link';
import { FilterPanel } from '@/features/public/filter-panel';
import { Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { FormSubmitButton } from '@/components/ui/form-submit-button';
import { Select } from '@/components/ui/select';
import { MultiSelect } from '@/components/ui/multi-select';
import { Checkbox } from '@/components/ui/checkbox';
import { publicJobsQuerySchema, type PublicJobListItem } from '@ltwnc/shared';
import { apiPage } from '@/lib/api/server';
import { getMeta } from '@/lib/api/meta';
import { JobCard, Pagination, EmptyState, DataError } from '@/features/public/components';
import { cleanQuery, first, queryString, type SearchQuery } from '@/features/public/query';
import { dictionary } from '@/i18n/config';
import type { Locale } from '@/lib/routes';
export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  return {
    title: dictionary(locale).jobs,
    alternates: { canonical: `/${locale}/jobs`, languages: { vi: '/vi/jobs', en: '/en/jobs' } },
  };
}
export default async function Jobs({
  params,
  searchParams,
}: {
  params: Promise<{ locale: Locale }>;
  searchParams: Promise<SearchQuery>;
}) {
  const { locale } = await params;
  const q = cleanQuery(await searchParams),
    t = dictionary(locale),
    vi = locale === 'vi';
  const parsed = publicJobsQuerySchema.safeParse(q);
  const [jobs, meta] = await Promise.allSettled([
    parsed.success
      ? apiPage<PublicJobListItem>(
          `/jobs?${queryString(q, ['q', 'skills', 'locationId', 'workMode', 'isPaid', 'sort', 'page'])}&limit=12`,
          { locale },
        )
      : Promise.reject(new Error('Invalid filters')),
    getMeta(locale, ['skills', 'locations']),
  ]);
  return (
    <>
      <section className="page-heading">
        <div className="container">
          <div className="breadcrumb">
            <Link href={`/${locale}`}>{t.home}</Link>
            <span>/</span>
            <span>{t.jobs}</span>
          </div>
          <h1>{vi ? 'Tìm nơi bắt đầu của bạn' : 'Find your place to begin'}</h1>
          <p>
            {vi
              ? 'Cơ hội thực tập phù hợp với kỹ năng và định hướng của bạn.'
              : 'Internships that fit your skills and ambitions.'}
          </p>
        </div>
      </section>
      <section className="section">
        <div className="container listing-layout">
          <FilterPanel title={vi ? 'Bộ lọc tìm kiếm' : 'Search filters'}>
            <form action={`/${locale}/jobs`}>
              <Input
                label={vi ? 'Từ khóa' : 'Keyword'}
                name="q"
                placeholder={t.keyword}
                defaultValue={first(q.q)}
                maxLength={100}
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
                name="workMode"
                label={t.workMode}
                placeholder={t.all}
                searchPlaceholder={vi ? 'Tìm hình thức...' : 'Search work modes...'}
                emptyLabel={vi ? 'Không tìm thấy hình thức' : 'No work modes found'}
                defaultValue={first(q.workMode) ?? ''}
                options={[
                  { value: 'ONSITE', label: vi ? 'Tại văn phòng' : 'On-site' },
                  { value: 'REMOTE', label: vi ? 'Từ xa' : 'Remote' },
                  { value: 'HYBRID', label: vi ? 'Kết hợp (Hybrid)' : 'Hybrid' },
                ]}
              />
              <MultiSelect
                name="skills"
                label={t.skills}
                placeholder={vi ? 'Chọn kỹ năng' : 'Choose skills'}
                searchPlaceholder={vi ? 'Tìm kỹ năng...' : 'Search skills...'}
                emptyLabel={vi ? 'Không có kỹ năng' : 'No skills'}
                clearLabel={vi ? 'Xóa chọn' : 'Clear'}
                values={Array.isArray(q.skills) ? q.skills : q.skills ? [q.skills] : []}
                options={
                  meta.status === 'fulfilled'
                    ? meta.value.skills.map((skill) => ({ value: skill.id, label: skill.name }))
                    : []
                }
                hint={
                  vi
                    ? 'Kết quả khớp ít nhất một kỹ năng đã chọn.'
                    : 'Results match at least one selected skill.'
                }
              />
              <Select
                name="sort"
                label={vi ? 'Sắp xếp' : 'Sort by'}
                searchPlaceholder={vi ? 'Tìm cách sắp xếp...' : 'Search sort options...'}
                emptyLabel={vi ? 'Không tìm thấy lựa chọn' : 'No options found'}
                defaultValue={first(q.sort) ?? 'newest'}
                options={[
                  { value: 'newest', label: t.newest },
                  { value: 'relevance', label: t.relevance },
                  { value: 'deadline', label: t.closeDeadline },
                ]}
              />
              <Checkbox
                name="isPaid"
                value="true"
                defaultChecked={q.isPaid === 'true'}
                label={t.paid}
              />
              <FormSubmitButton
                className="btn btn-primary"
                pendingLabel={locale === 'vi' ? 'Đang lọc...' : 'Filtering...'}
              >
                <Search size={16} />
                {t.filter}
              </FormSubmitButton>
              <Link className="text-link mt-4 justify-center w-full" href={`/${locale}/jobs`}>
                {t.reset}
              </Link>
            </form>
          </FilterPanel>
          <div className="listing-main">
            <div className="results-top">
              <h2>{t.jobs}</h2>
              <span>
                {jobs.status === 'fulfilled'
                  ? `${jobs.value.meta.total} ${vi ? 'cơ hội' : 'opportunities'}`
                  : ''}
              </span>
            </div>
            <div className="grid-jobs">
              {jobs.status === 'rejected' ? (
                parsed.success ? (
                  <DataError locale={locale} />
                ) : (
                  <EmptyState
                    locale={locale}
                    message={
                      vi
                        ? 'Bộ lọc không hợp lệ. Vui lòng xóa và chọn lại.'
                        : 'Invalid filters. Please clear and try again.'
                    }
                  />
                )
              ) : jobs.value.data.length ? (
                jobs.value.data.map((job) => <JobCard key={job.id} job={job} locale={locale} />)
              ) : (
                <EmptyState locale={locale} />
              )}
            </div>
            {jobs.status === 'fulfilled' && (
              <Pagination
                meta={jobs.value.meta}
                base={`/${locale}/jobs`}
                query={q}
                locale={locale}
              />
            )}
          </div>
        </div>
      </section>
    </>
  );
}
