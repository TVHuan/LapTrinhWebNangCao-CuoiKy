import Link from 'next/link';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import type { CandidateApplication } from '@ltwnc/shared';
import { requireUser } from '@/lib/auth/require-user';
import { apiData } from '@/lib/api/server';
import { ApiRequestError } from '@/lib/api/errors';
import { ActionForm } from '@/features/candidate/action-form';
import { dictionary, statusLabel } from '@/i18n/config';
import { StatusBadge } from '@/components/ui/status-badge';
import type { Locale } from '@/lib/routes';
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
  return (
    <>
      <header className="candidate-page-heading application-detail-heading">
        <div className="breadcrumb">
          <Link href={`/${locale}/candidate/applications`}>{t.applications}</Link>
          <span>/</span>
          <span>{t.details}</span>
        </div>
        <h1>{a.job.title}</h1>
        <p className="application-company">{a.job.company.name}</p>
      </header>
      <div className="panel application-detail-card mb-6">
        <div className="flex justify-between items-center gap-4 mb-5">
          <StatusBadge status={a.status} label={statusLabel(a.status, locale)} />
          <Link className="text-link" href={`/${a.job.locale}/jobs/${a.job.slug}`}>
            {locale === 'vi' ? 'Xem tin' : 'View job'} ↗
          </Link>
        </div>
        <div className="detail-row">
          <span>CV</span>
          <strong>{a.cv.originalName}</strong>
        </div>
        <div className="mt-4">
          <ActionForm locale={locale} operation="cv-download" id={a.cv.id} label={t.download} />
        </div>
        {a.coverLetter && (
          <>
            <h3 className="mt-6 mb-3">{t.cover}</h3>
            <p className="text-sm whitespace-pre-wrap">{a.coverLetter}</p>
          </>
        )}
        {['SUBMITTED', 'REVIEWING', 'INTERVIEW'].includes(a.status) && (
          <div className="mt-6">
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
      <section className="panel">
        <h2>{vi ? 'Tiến trình ứng tuyển' : 'Application timeline'}</h2>
        <ol className="timeline">
          {a.history.map((h, i) => (
            <li key={`${h.changedAt}-${i}`}>
              <strong>{statusLabel(h.toStatus, locale)}</strong>
              <br />
              <time dateTime={h.changedAt}>
                {new Date(h.changedAt).toLocaleString(vi ? 'vi-VN' : 'en-GB')}
              </time>
              {h.note && <p className="whitespace-pre-wrap">{h.note}</p>}
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
