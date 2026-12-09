import Link from 'next/link';
import type { CandidateProfile, CvFile, CandidateApplicationListItem } from '@ltwnc/shared';
import { requireVerifiedUser } from '@/lib/auth/require-user';
import { apiData, apiPage } from '@/lib/api/server';
import { dictionary, statusLabel } from '@/i18n/config';
import { StatusBadge } from '@/components/ui/status-badge';
import { AccountForm } from '@/features/account/account-form';
import { buttonVariants } from '@/components/ui/button';
import type { Locale } from '@/lib/routes';
import { companyInitials } from '@/lib/company-initials';
import { formatDate } from '@/lib/format-date';

function CompanyThumb({ name, logoUrl }: { name: string; logoUrl: string | null }) {
  const initials = companyInitials(name);

  return (
    <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#e1e9e5] bg-[#f4f8f6] text-xs font-bold text-[#0f5d4e]">
      {logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logoUrl} alt={name} className="h-full w-full object-cover" />
      ) : (
        initials
      )}
    </div>
  );
}

export default async function CandidateAccountOverview({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}) {
  const { locale } = await params;
  const { user, token } = await requireVerifiedUser(['CANDIDATE'], locale);
  const t = dictionary(locale);
  const vi = locale === 'vi';

  const [profile, cvs, applications] = await Promise.all([
    apiData<CandidateProfile>('/me/profile', { token, locale }),
    apiData<CvFile[]>('/me/cvs', { token, locale }),
    apiPage<CandidateApplicationListItem>('/me/applications?limit=5', { token, locale }),
  ]);

  return (
    <>
      <h1>{vi ? 'Tài khoản' : 'Account'}</h1>
      <p>
        {vi
          ? 'Theo dõi hành trình ứng tuyển và quản lý thông tin, bảo mật tài khoản của bạn.'
          : 'Track your internship journey and manage your account details and security.'}
      </p>

      {/* Phần trên: Tổng quan */}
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
              ? 'Bổ sung thông tin cơ bản, học vấn và kỹ năng để tăng điểm khớp việc làm. Dự án là bước không bắt buộc.'
              : 'Complete basic information, education and skills to improve job matching. Projects are optional.'}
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
            className={buttonVariants({ variant: 'primary', className: 'mt-3' })}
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
                ? 'Hồ sơ của bạn đã đủ điều kiện. Tạo hoặc tải CV PDF tối đa 5 MB để chọn khi nộp đơn.'
                : 'Your required profile steps are complete. Create or upload a PDF CV up to 5 MB.'
              : vi
                ? 'Hồ sơ và CV đã sẵn sàng. Khám phá các vị trí phù hợp với kỹ năng của bạn.'
                : 'Your profile and CV are ready. Explore roles that match your skills.'}
          </p>
          <Link
            className={buttonVariants({ variant: 'primary', className: 'mt-3' })}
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
        <div className="mb-10 space-y-3">
          {applications.data.map((a) => (
            <Link
              className="row-card"
              key={a.id}
              href={`/${locale}/candidate/applications/${a.id}`}
            >
              <div className="flex min-w-0 items-center gap-3.5">
                <CompanyThumb name={a.job.company.name} logoUrl={a.job.company.logoUrl} />
                <div className="min-w-0">
                  <h3 className="truncate">{a.job.title}</h3>
                  <p>
                    {a.job.company.name} · {formatDate(a.submittedAt, vi ? 'vi' : 'en')}
                  </p>
                </div>
              </div>
              <StatusBadge status={a.status} label={statusLabel(a.status, locale)} />
            </Link>
          ))}
        </div>
      ) : (
        <div className="empty-state mb-10">
          <h3>{vi ? 'Chưa có đơn ứng tuyển' : 'No applications yet'}</h3>
          <p>
            {vi
              ? 'Sau khi gửi đơn, bạn có thể theo dõi trạng thái và phản hồi tại đây.'
              : 'Once you apply, you can follow your application status and responses here.'}
          </p>
        </div>
      )}

      {/* Phần dưới: Cài đặt tài khoản (xếp trên - dưới) */}
      <section className="border-t border-[#e1e9e5] pt-8">
        <h2 className="mb-5 text-xl font-bold text-[#172c29]">
          {vi ? 'Cài đặt tài khoản' : 'Account settings'}
        </h2>
        <div className="account-grid">
          <section className="panel">
            <h3>{vi ? 'Thông tin cá nhân' : 'Personal information'}</h3>
            <AccountForm locale={locale} kind="profile" user={user} />
          </section>
          <section className="panel">
            <h3>{vi ? 'Ảnh đại diện' : 'Profile picture'}</h3>
            <AccountForm locale={locale} kind="avatar" user={user} />
          </section>
          <section className="panel">
            <h3>{vi ? 'Bảo mật' : 'Security'}</h3>
            <AccountForm locale={locale} kind="password" user={user} />
          </section>
          <section className="panel">
            <h3>{vi ? 'Quản lý phiên đăng nhập' : 'Manage sessions'}</h3>
            <p className="mb-5 text-sm">
              {vi
                ? 'Kết thúc mọi phiên đăng nhập, kể cả phiên trên thiết bị này.'
                : 'End all active sessions, including this device.'}
            </p>
            <AccountForm locale={locale} kind="logout-all" user={user} />
          </section>
        </div>
      </section>
    </>
  );
}

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  return { title: locale === 'vi' ? 'Tài khoản' : 'Account' };
}
