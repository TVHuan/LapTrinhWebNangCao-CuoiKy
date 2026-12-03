import Link from 'next/link';
import type { SavedJobItem, RecommendedJob } from '@ltwnc/shared';
import { requireUser } from '@/lib/auth/require-user';
import { apiPage, apiData } from '@/lib/api/server';
import type { CandidateProfile } from '@ltwnc/shared';
import { ActionForm } from './action-form';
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
    saved = kind === 'saved-jobs';
  const page = Math.max(1, Number(first(query.page)) || 1);
  if (!saved) {
    const p = await apiData<CandidateProfile>('/me/profile', { token, locale });
    if (!p.skills.length)
      return (
        <>
          <h1>{t.recommended}</h1>
          <div className="panel mt-6">
            <p>
              {locale === 'vi'
                ? 'Thêm kỹ năng vào hồ sơ để nhận gợi ý phù hợp.'
                : 'Add skills to your profile for personalized recommendations.'}
            </p>
            <Link
              className="btn btn-primary mt-5"
              href={`/${locale}/candidate/profile?step=skills`}
            >
              {t.profile} →
            </Link>
          </div>
        </>
      );
  }
  const jobs = await apiPage<SavedJobItem | RecommendedJob>(`/me/${kind}?page=${page}&limit=12`, {
    token,
    locale,
  });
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
        {jobs.data.length ? (
          jobs.data.map((j) => (
            <JobCard key={j.id} job={j} locale={locale}>
              {'isAcceptingApplications' in j ? (
                <div>
                  <span className="status-pill">
                    {j.isAcceptingApplications ? t.active : t.closed}
                  </span>
                  <ActionForm locale={locale} operation="unsave" id={j.id} label={t.unsave} />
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
          <EmptyState locale={locale} />
        )}
      </div>
      <Pagination
        meta={jobs.meta}
        base={`/${locale}/candidate/${kind}`}
        query={query}
        locale={locale}
      />
    </>
  );
}
