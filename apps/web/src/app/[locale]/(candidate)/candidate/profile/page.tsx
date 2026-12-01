import { dictionary } from '@/i18n/config';
import dynamic from 'next/dynamic';
import type { CandidateProfile } from '@ltwnc/shared';
import { requireUser } from '@/lib/auth/require-user';
import { apiData } from '@/lib/api/server';
import { getMeta } from '@/lib/api/meta';
import { safeReturnTo, type Locale } from '@/lib/routes';
import { first, type SearchQuery } from '@/features/public/query';
import { steps, type Step } from '@/features/candidate/profile-draft';
const ProfileEditor = dynamic(() => import('@/features/candidate/profile-editor'), {
  loading: () => <p role="status">Đang tải / Loading…</p>,
});
export default async function Profile({
  params,
  searchParams,
}: {
  params: Promise<{ locale: Locale }>;
  searchParams: Promise<SearchQuery>;
}) {
  const { locale } = await params,
    q = await searchParams,
    { token, user } = await requireUser(['CANDIDATE'], locale);
  const [profile, meta] = await Promise.all([
    apiData<CandidateProfile>('/me/profile', { token, locale }),
    getMeta(locale),
  ]);
  const step = first(q.step) as Step | undefined;
  return (
    <>
      <h1>{locale === 'vi' ? 'Hồ sơ của tôi' : 'My profile'}</h1>
      <p>
        {locale === 'vi'
          ? 'Kể câu chuyện của bạn qua kinh nghiệm, kỹ năng và dự án.'
          : 'Tell your story through your education, skills and projects.'}
      </p>
      <ProfileEditor
        locale={locale}
        userId={user.id}
        profile={profile}
        skills={meta.skills}
        locations={meta.locations}
        initialStep={step && steps.includes(step) ? step : 'basic'}
        returnTo={q.returnTo ? safeReturnTo(first(q.returnTo), `/${locale}/jobs`) : undefined}
      />
    </>
  );
}

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  return { title: dictionary(locale).profile };
}
