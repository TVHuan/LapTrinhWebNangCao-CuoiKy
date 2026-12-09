import Link from 'next/link';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import { Building2, Calendar, ExternalLink, FileText } from 'lucide-react';
import type { CandidateApplication } from '@ltwnc/shared';
import { requireUser } from '@/lib/auth/require-user';
import { apiData } from '@/lib/api/server';
import { ApiRequestError } from '@/lib/api/errors';
import { ActionForm } from '@/features/candidate/action-form';
import { dictionary, statusLabel } from '@/i18n/config';
import { StatusBadge } from '@/components/ui/status-badge';
import { InterviewSummary } from '@/features/applications/interview-summary';
import type { Locale } from '@/lib/routes';
import { companyInitials } from '@/lib/company-initials';
import { formatDateTime } from '@/lib/format-date';

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  return {
    title: locale === 'en' ? 'Application details' : 'Chi tiết đơn ứng tuyển',
    robots: { index: false, follow: false },
  };
}

export default async function Application({
  params,
}: {
  params: Promise<{ locale: Locale; id: string }>;
}) {
  const { locale, id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const { token } = await requireUser(['CANDIDATE'], locale),
    t = dictionary(locale),
    vi = locale === 'vi';
  let a: CandidateApplication;
  try {
    a = await apiData<CandidateApplication>(`/me/applications/${id}`, { token, locale });
  } catch (e) {
    if (e instanceof ApiRequestError && e.statusCode === 404) notFound();
    throw e;
  }

  const initials = companyInitials(a.job.company.name);

  return (
    <>
      <div className="breadcrumb">
        <Link href={`/${locale}/candidate/applications`}>{t.applications}</Link>
        <span>/</span>
        <span>{t.details}</span>
      </div>

      {/* Header với Logo công ty lớn, tiêu đề cân đối, căn thẳng hàng */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#e1e9e5] bg-white p-5">
        {/* basis: khi hẹp, nút "Xem tin tuyển dụng" xuống dòng thay vì ép tiêu đề thành 5 dòng. */}
        <div className="flex min-w-0 flex-1 basis-[26rem] items-center gap-4">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[#dce6e0] bg-white p-1.5 text-lg font-extrabold text-[#0f5d4e] shadow-2xs">
            {a.job.company.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={a.job.company.logoUrl}
                alt={a.job.company.name}
                className="h-full w-full object-contain"
              />
            ) : (
              initials
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="!m-0 !text-[22px] !leading-snug font-bold text-[#172c29]">
                {a.job.title}
              </h1>
              <StatusBadge status={a.status} label={statusLabel(a.status, locale)} />
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-[#52675c]">
              <Link
                href={`/${a.job.company.locale}/companies/${a.job.company.slug}`}
                className="inline-flex items-center gap-1.5 font-semibold text-[#172c29] hover:text-[#0f5d4e]"
              >
                <Building2 size={15} className="text-[#0f5d4e]" />
                {a.job.company.name}
              </Link>
              <span className="inline-flex items-center gap-1.5">
                <Calendar size={14} className="text-[#62736f]" />
                {vi ? 'Nộp ngày: ' : 'Submitted: '}
                {formatDateTime(a.submittedAt, vi ? 'vi' : 'en')}
              </span>
            </div>
          </div>
        </div>
        <Link
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#d6e4dc] bg-white px-3.5 py-2 text-xs font-semibold text-[#0f5d4e] transition hover:border-[#0f5d4e] hover:bg-[#ecf3ef]"
          href={`/${a.job.locale}/jobs/${a.job.slug}`}
        >
          <span>{vi ? 'Xem tin tuyển dụng' : 'View job posting'}</span>
          <ExternalLink size={14} />
        </Link>
      </div>

      {/* Split Pane 2 ngăn Trái (Thông tin đơn) - Phải (Tiến trình ứng tuyển), căn thẳng mép trên */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(300px,0.75fr)]">
        {/* Ngăn trái: Thông tin đơn, CV, Thư giới thiệu, Thao tác */}
        <div className="panel !m-0 space-y-6">
          <div>
            <h2 className="!mt-0 mb-3 text-base font-bold text-[#172c29]">
              {vi ? 'Hồ sơ & CV đã nộp' : 'Submitted CV & Details'}
            </h2>
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#e1e9e5] bg-[#f8fbf9] p-4">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#ecf3ef] text-[#0f5d4e]">
                  <FileText size={18} />
                </span>
                <div className="min-w-0">
                  <p className="!m-0 truncate text-sm font-bold text-[#172c29]">
                    {a.cv.originalName}
                  </p>
                  <p className="!m-0 text-xs text-[#62736f]">
                    {vi ? 'Bản CV cố định tại thời điểm nộp đơn' : 'Snapshot CV at submission'}
                  </p>
                </div>
              </div>
              <ActionForm locale={locale} operation="cv-download" id={a.cv.id} label={t.download} />
            </div>
          </div>

          {a.coverLetter && (
            <div className="border-t border-[#eef2f0] pt-5">
              <h3 className="mb-2.5 text-sm font-bold text-[#172c29]">{t.cover}</h3>
              <p className="whitespace-pre-wrap rounded-xl border border-[#eef2f0] bg-[#fafaf7] p-4 text-sm leading-relaxed text-[#2c3e3a]">
                {a.coverLetter}
              </p>
            </div>
          )}

          {['SUBMITTED', 'REVIEWING', 'INTERVIEW'].includes(a.status) && (
            <div className="border-t border-[#eef2f0] pt-5">
              <ActionForm
                locale={locale}
                operation="withdraw"
                id={a.id}
                label={t.withdraw}
                variant="btn-danger"
                confirm={
                  vi
                    ? 'Sau khi rút đơn, bạn không thể ứng tuyển lại vào tin này. Bạn có chắc muốn tiếp tục?'
                    : 'Once withdrawn, you cannot apply to this job again. Are you sure you want to continue?'
                }
              />
            </div>
          )}
        </div>

        {/* Ngăn phải: Tiến trình ứng tuyển */}
        <aside className="panel !m-0 lg:sticky lg:top-24">
          <h2 className="!mt-0 mb-4 text-base font-bold text-[#172c29]">
            {vi ? 'Tiến trình ứng tuyển' : 'Application timeline'}
          </h2>
          <ol className="timeline">
            {a.history.map((h, i) => (
              <li key={`${h.changedAt}-${i}`}>
                <strong>{statusLabel(h.toStatus, locale)}</strong>
                <br />
                <time dateTime={h.changedAt}>{formatDateTime(h.changedAt, vi ? 'vi' : 'en')}</time>
                {h.interview && <InterviewSummary interview={h.interview} locale={locale} />}
                {h.note && <p className="mt-1 whitespace-pre-wrap text-sm">{h.note}</p>}
              </li>
            ))}
          </ol>
        </aside>
      </div>
    </>
  );
}
