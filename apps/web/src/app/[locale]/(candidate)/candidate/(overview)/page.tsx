import Link from 'next/link';
import type { CandidateProfile, CvFile, CandidateApplicationListItem } from '@ltwnc/shared';
import { requireUser } from '@/lib/auth/require-user';
import { apiData, apiPage } from '@/lib/api/server';
import { dictionary, statusLabel } from '@/i18n/config';
import { StatusBadge } from '@/components/ui/status-badge';
import type { Locale } from '@/lib/routes';
export default async function Overview({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params,
    { token } = await requireUser(['CANDIDATE'], locale),
    t = dictionary(locale),
    vi = locale === 'vi';
  const [profile, cvs, applications] = await Promise.all([
    apiData<CandidateProfile>('/me/profile', { token, locale }),
    apiData<CvFile[]>('/me/cvs', { token, locale }),
    apiPage<CandidateApplicationListItem>('/me/applications?limit=5', { token, locale }),
  ]);
  return (
    <>
      <h1>{vi ? 'Mỗi bước nhỏ, thêm một cơ hội.' : 'One step closer to your next opportunity.'}</h1>
      <p>
        {vi
          ? 'Hoàn thiện hồ sơ và theo dõi hành trình ứng tuyển của bạn.'
          : 'Build your profile and follow your application journey.'}
      </p>
      <div className="stats-grid">
        <div className="stat">
          <strong>{profile.completion.percent}%</strong>
          <span>{t.profile}</span>
        </div>
        <div className="stat">
          <strong>{applications.meta.total}</strong>
          <span>{t.applications}</span>
        </div>
        <div className="stat">
          <strong>{cvs.length}/5</strong>
          <span>CV</span>
        </div>
      </div>
      {!profile.completion.canApply && (
        <section className="panel mb-7">
          <h2>{vi ? 'Sẵn sàng trước cơ hội tiếp theo' : 'Get ready for your next opportunity'}</h2>
          <p>
            {vi
              ? 'Hoàn thành thông tin cơ bản, học vấn và kỹ năng để ứng tuyển. Dự án là bước không bắt buộc.'
              : 'Complete basic information, education and skills to start applying. Projects are optional.'}
          </p>
          <div
            className="progress-track"
            role="progressbar"
            aria-valuenow={profile.completion.percent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={t.profile}
          >
            <span style={{ width: `${profile.completion.percent}%` }} />
          </div>
          <Link
            className="btn btn-primary mt-3"
            href={`/${locale}/candidate/profile?step=${profile.completion.missingRequired[0]?.toLowerCase() ?? 'basic'}`}
          >
            {t.profile} →
          </Link>
        </section>
      )}
      {profile.completion.canApply && (cvs.length === 0 || applications.meta.total === 0) && (
        <section className="panel mb-7">
          <h2>
            {cvs.length === 0
              ? vi
                ? 'Thêm CV để sẵn sàng ứng tuyển'
                : 'Add a CV to get ready to apply'
              : vi
                ? 'Tìm cơ hội đầu tiên của bạn'
                : 'Find your first opportunity'}
          </h2>
          <p>
            {cvs.length === 0
              ? vi
                ? 'Hồ sơ của bạn đã đủ điều kiện. Tải CV PDF tối đa 5 MB để chọn khi nộp đơn.'
                : 'Your required profile steps are complete. Upload a PDF CV up to 5 MB to use in your applications.'
              : vi
                ? 'Hồ sơ và CV đã sẵn sàng. Khám phá các vị trí phù hợp với kỹ năng của bạn.'
                : 'Your profile and CV are ready. Explore roles that match your skills.'}
          </p>
          <Link
            className="btn btn-primary mt-3"
            href={
              cvs.length === 0
                ? `/${locale}/candidate/cvs`
                : `/${locale}/candidate/recommended-jobs`
            }
          >
            {cvs.length === 0 ? t.upload : t.recommended} →
          </Link>
        </section>
      )}
      <div className="section-top">
        <h2>{vi ? 'Đơn gần đây' : 'Recent applications'}</h2>
        <Link className="text-link" href={`/${locale}/candidate/applications`}>
          {vi ? 'Xem tất cả' : 'View all'} →
        </Link>
      </div>
      {applications.data.length ? (
        applications.data.map((a) => (
          <Link
            className="row-card candidate-application-card"
            key={a.id}
            href={`/${locale}/candidate/applications/${a.id}`}
          >
            <div className="candidate-application-info">
              <h3>{a.job.title}</h3>
              <p className="application-company">{a.job.company.name}</p>
              <p className="application-date">
                <time dateTime={a.submittedAt}>
                  {new Date(a.submittedAt).toLocaleDateString(vi ? 'vi-VN' : 'en-GB')}
                </time>
              </p>
            </div>
            <StatusBadge status={a.status} label={statusLabel(a.status, locale)} />
          </Link>
        ))
      ) : (
        <div className="empty-state">
          <h3>{vi ? 'Chưa có đơn ứng tuyển' : 'No applications yet'}</h3>
          <p>
            {vi
              ? 'Sau khi gửi đơn, bạn có thể theo dõi trạng thái và phản hồi tại đây.'
              : 'Once you apply, you can follow your application status and responses here.'}
          </p>
        </div>
      )}
    </>
  );
}

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  return { title: dictionary(locale).overview };
}
