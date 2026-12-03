import Link from 'next/link';
import { FilterPanel } from '@/features/public/filter-panel';
import { Search } from 'lucide-react';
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
    getMeta(locale),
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
              <label className="field">
                {vi ? 'Từ khóa' : 'Keyword'}
                <input name="q" placeholder={t.keyword} defaultValue={first(q.q)} maxLength={200} />
              </label>
              <label className="field">
                {t.location}
                <select name="locationId" defaultValue={first(q.locationId) ?? ''}>
                  <option value="">{t.all}</option>
                  {meta.status === 'fulfilled' &&
                    meta.value.locations.map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.name}
                      </option>
                    ))}
                </select>
              </label>
              <label className="field">
                {t.workMode}
                <select name="workMode" defaultValue={first(q.workMode) ?? ''}>
                  <option value="">{t.all}</option>
                  <option value="ONSITE">{vi ? 'Tại văn phòng' : 'On-site'}</option>
                  <option value="REMOTE">{vi ? 'Từ xa' : 'Remote'}</option>
                  <option value="HYBRID">{vi ? 'Kết hợp (Hybrid)' : 'Hybrid'}</option>
                </select>
              </label>
              <label className="field">
                {t.skills}
                <select
                  multiple
                  name="skills"
                  defaultValue={Array.isArray(q.skills) ? q.skills : q.skills ? [q.skills] : []}
                  size={4}
                >
                  {meta.status === 'fulfilled' &&
                    meta.value.skills.map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.name}
                      </option>
                    ))}
                </select>
                <small>
                  {vi
                    ? 'Khớp ít nhất một kỹ năng. Giữ Ctrl/⌘ để chọn nhiều.'
                    : 'Matches at least one skill. Hold Ctrl/⌘ to select more.'}
                </small>
              </label>
              <label className="field">
                {vi ? 'Sắp xếp' : 'Sort by'}
                <select name="sort" defaultValue={first(q.sort) ?? 'newest'}>
                  <option value="newest">{t.newest}</option>
                  <option value="relevance">{t.relevance}</option>
                  <option value="deadline">{t.closeDeadline}</option>
                </select>
              </label>
              <label className="field-check">
                <input
                  type="checkbox"
                  name="isPaid"
                  value="true"
                  defaultChecked={q.isPaid === 'true'}
                />
                {t.paid}
              </label>
              <button className="btn btn-primary">
                <Search size={16} />
                {t.filter}
              </button>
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
