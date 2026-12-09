import Link from 'next/link';
import { RevealGroup, RevealItem } from '@/components/motion/reveal';
import { FilterPanel } from '@/features/public/filter-panel';
import { Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { FilterForm } from '@/components/ui/filter-form';
import { FormSubmitButton } from '@/components/ui/form-submit-button';
import { Select } from '@/components/ui/select';
import { IndustrySkillsFilter } from '@/features/public/industry-skills-filter';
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
  const rawQuery = cleanQuery(await searchParams),
    t = dictionary(locale),
    vi = locale === 'vi';
  const parsed = publicJobsQuerySchema.safeParse(rawQuery);
  const q: SearchQuery = parsed.success
    ? Object.fromEntries(
        Object.entries(parsed.data)
          .filter(([key, value]) => key !== 'limit' && value !== undefined)
          .map(([key, value]) => [key, Array.isArray(value) ? value : String(value)]),
      )
    : rawQuery;
  const [jobs, meta] = await Promise.allSettled([
    parsed.success
      ? apiPage<PublicJobListItem>(
          `/jobs?${queryString(q, ['q', 'skills', 'industryId', 'positionId', 'locationId', 'workMode', 'isPaid', 'sort', 'page'])}&limit=12`,
          { locale },
        )
      : Promise.reject(new Error('Invalid filters')),
    getMeta(locale, ['skills', 'industries', 'locations', 'workModes', 'positions']),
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
            <FilterForm action={`/${locale}/jobs`}>
              <Input
                label={vi ? 'Từ khóa' : 'Keyword'}
                name="q"
                placeholder={t.keyword}
                defaultValue={first(q.q)}
                maxLength={100}
              />
              <Select
                name="positionId"
                label={vi ? 'Vị trí công việc' : 'Job position'}
                placeholder={t.all}
                searchPlaceholder={vi ? 'Tìm vị trí...' : 'Search positions...'}
                emptyLabel={vi ? 'Không tìm thấy vị trí' : 'No positions found'}
                defaultValue={first(q.positionId) ?? ''}
                options={
                  meta.status === 'fulfilled'
                    ? meta.value.positions.map((pos) => ({
                        value: pos.id,
                        label: pos.name,
                      }))
                    : []
                }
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
                options={
                  meta.status === 'fulfilled'
                    ? meta.value.workModes.map((mode) => ({ value: mode.code, label: mode.name }))
                    : []
                }
              />
              <IndustrySkillsFilter
                key={`${first(q.industryId) ?? ''}:${JSON.stringify(q.skills ?? [])}`}
                locale={locale}
                industries={meta.status === 'fulfilled' ? meta.value.industries : []}
                skills={meta.status === 'fulfilled' ? meta.value.skills : []}
                initialIndustry={first(q.industryId)}
                initialSkills={Array.isArray(q.skills) ? q.skills : q.skills ? [q.skills] : []}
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
              <div className="col-span-full pt-1">
                <Checkbox
                  name="isPaid"
                  value="true"
                  defaultChecked={q.isPaid === 'true'}
                  label={t.paid}
                />
              </div>
              <div className="col-span-full mt-4 flex flex-col gap-3">
                <FormSubmitButton
                  className="btn btn-primary w-full justify-center"
                  pendingLabel={locale === 'vi' ? 'Đang lọc...' : 'Filtering...'}
                >
                  <Search size={16} />
                  {t.filter}
                </FormSubmitButton>
                <Link className="text-link w-full justify-center" href={`/${locale}/jobs`}>
                  {t.reset}
                </Link>
              </div>
            </FilterForm>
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
            <RevealGroup className="grid-jobs">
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
                jobs.value.data.map((job) => (
                  <RevealItem className="reveal-item" key={job.id}>
                    <JobCard job={job} locale={locale} />
                  </RevealItem>
                ))
              ) : (
                <EmptyState locale={locale} />
              )}
            </RevealGroup>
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
