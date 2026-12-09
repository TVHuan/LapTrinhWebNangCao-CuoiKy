import Link from 'next/link';
import type { SavedJobItem, RecommendedJob } from '@ltwnc/shared';
import { requireUser } from '@/lib/auth/require-user';
import { apiPage, apiData } from '@/lib/api/server';
import { JobCard, EmptyState, Pagination } from '@/features/public/components';
import { first, type SearchQuery } from '@/features/public/query';
import { dictionary } from '@/i18n/config';
import type { Locale } from '@/lib/routes';
export async function JobLibrary({
  locale,
  kind,
  query,
}: {
  locale: Locale;
  kind: 'saved-jobs' | 'recommended-jobs';
  query: SearchQuery;
}) {
  const { token } = await requireUser(['CANDIDATE'], locale),
    t = dictionary(locale),
    saved = kind === 'saved-jobs',
    vi = locale === 'vi';
  const page = Math.max(1, Number(first(query.page)) || 1);
  const savedPage = saved
    ? await apiPage<SavedJobItem>(`/me/saved-jobs?page=${page}&limit=12`, { token, locale })
    : null;
  const jobs: (SavedJobItem | RecommendedJob)[] = savedPage
    ? savedPage.data
    : await apiData<RecommendedJob[]>('/me/recommended-jobs', { token, locale });
  return (
    <>
      <h1>{saved ? t.saved : t.recommended}</h1>
      <p>
        {saved
          ? locale === 'vi'
            ? 'Những cơ hội bạn muốn quay lại.'
            : 'Opportunities worth coming back to.'
          : locale === 'vi'
            ? 'Gợi ý dựa trên kỹ năng trong hồ sơ của bạn.'
            : 'Recommendations based on your profile skills.'}
      </p>
      <div
        className="grid-jobs"
        style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(min(280px,100%),1fr))' }}
      >
        {jobs.length ? (
          jobs.map((j) => (
            <JobCard key={j.id} job={j} locale={locale} initialSaved={saved}>
              {'isAcceptingApplications' in j ? (
                <div>
                  <span className="status-pill">
                    {j.isAcceptingApplications ? t.active : t.closed}
                  </span>
                </div>
              ) : (
                <div>
                  <strong className="salary">
                    {j.matchScore}% {locale === 'vi' ? 'khớp' : 'match'}
                  </strong>
                  <span className="block mt-1">
                    {j.matchedSkills.map((s) => s.name).join(', ')}
                  </span>
                </div>
              )}
            </JobCard>
          ))
        ) : (
          <div className="flex flex-col items-center gap-3" style={{ gridColumn: '1 / -1' }}>
            <EmptyState
              locale={locale}
              message={
                saved
                  ? vi
                    ? 'Bạn chưa lưu việc nào'
                    : 'No saved jobs yet'
                  : vi
                    ? 'Chưa có gợi ý phù hợp'
                    : 'No recommendations yet'
              }
              hint={
                saved
                  ? vi
                    ? 'Bấm biểu tượng trái tim trên tin tuyển dụng để lưu lại và xem sau.'
                    : 'Tap the heart on any job to keep it here for later.'
                  : vi
                    ? 'Thêm kỹ năng và vị trí mong muốn vào hồ sơ để nhận gợi ý sát hơn.'
                    : 'Add skills and preferred roles to your profile for better matches.'
              }
            />
            <Link
              className="btn btn-primary"
              href={saved ? `/${locale}/jobs` : `/${locale}/candidate/profile?step=skills`}
            >
              {saved ? (vi ? 'Khám phá việc thực tập' : 'Browse internships') : t.profile}
            </Link>
          </div>
        )}
      </div>
      {savedPage && (
        <Pagination
          meta={savedPage.meta}
          base={`/${locale}/candidate/${kind}`}
          query={query}
          locale={locale}
        />
      )}
    </>
  );
}
