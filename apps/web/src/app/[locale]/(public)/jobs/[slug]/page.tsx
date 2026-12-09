import Link from 'next/link';
import { Suspense } from 'react';
import { permanentRedirect } from 'next/navigation';
import { buildJobPostingJsonLd, serializeJsonLd } from '@ltwnc/shared/client';
import { getJob } from '@/features/public/data';
import { CompanyLogo, salary, workModeLabel } from '@/features/public/components';
import { JobActions } from '@/features/candidate/job-actions';
import { plainExcerpt, seoAlternates, stripLeadingHeading } from '@/lib/seo';
import { dictionary } from '@/i18n/config';
import type { Locale } from '@/lib/routes';
import { formatDate } from '@/lib/format-date';
type Props = { params: Promise<{ locale: Locale; slug: string }> };
// Mảng rỗng: không dựng sẵn lúc build, mỗi tin được render lần đầu khi có người mở rồi cache (ISR,
// làm mới theo revalidate 300s của dữ liệu và revalidateTag khi tin thay đổi).
export function generateStaticParams() {
  return [];
}
export async function generateMetadata({ params }: Props) {
  const { locale, slug } = await params;
  const j = await getJob(slug, locale);
  const description = plainExcerpt(j.description);
  return {
    title: j.title,
    description,
    alternates: seoAlternates('jobs', locale, j.canonicalSlug, j.alternates),
    robots: { index: j.seo.indexable, follow: true },
    openGraph: { title: j.title, description },
  };
}
export default async function JobDetail({ params }: Props) {
  const { locale, slug } = await params,
    j = await getJob(slug, locale),
    t = dictionary(locale),
    vi = locale === 'vi';
  if (slug !== j.canonicalSlug) permanentRedirect(`/${locale}/jobs/${j.canonicalSlug}`);
  const ld = buildJobPostingJsonLd(j);
  return (
    <>
      {ld && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(ld) }}
        />
      )}
      <section className="page-heading">
        <div className="container">
          <div className="breadcrumb">
            <Link href={`/${locale}/jobs`}>{t.jobs}</Link>
            <span>/</span>
            <span>{j.title}</span>
          </div>
          <div className="detail-title">
            <CompanyLogo name={j.company.name} url={j.company.logoUrl} />
            <div>
              <h1>{j.title}</h1>
              <p>
                <Link href={`/${j.company.locale}/companies/${j.company.slug}`}>
                  {j.company.name}
                </Link>{' '}
                · {j.location?.name ?? (vi ? 'Từ xa' : 'Remote')} ·{' '}
                {j.workModeName ?? workModeLabel(j.workMode, locale)}
              </p>
            </div>
          </div>
          <div className="tags">
            {j.skills.map((s) => (
              <span key={s.id}>
                {s.name}
                {s.isRequired ? ' *' : ''}
              </span>
            ))}
          </div>
          <div className="flex gap-4 text-sm">
            {j.alternates
              .filter((a) => a.locale !== locale)
              .map((a) => (
                <Link className="text-link" key={a.locale} href={`/${a.locale}/jobs/${a.slug}`}>
                  {a.locale === 'en' ? 'Read in English' : 'Đọc tiếng Việt'}
                </Link>
              ))}
          </div>
        </div>
      </section>
      <section className="section">
        <div className="container detail-grid">
          <div>
            {[
              [vi ? 'Mô tả công việc' : 'Job description', j.descriptionHtml],
              [vi ? 'Yêu cầu ứng viên' : 'Requirements', j.requirementsHtml],
              [vi ? 'Quyền lợi' : 'Benefits', j.benefitsHtml],
            ].map(
              ([title, html]) =>
                html && (
                  <section key={title} className="panel">
                    <h2>{title}</h2>
                    <div
                      className="prose"
                      dangerouslySetInnerHTML={{ __html: stripLeadingHeading(html, title ?? '') }}
                    />
                  </section>
                ),
            )}
          </div>
          <aside id="application-action" className="panel detail-summary">
            <h2>{vi ? 'Thông tin cơ hội' : 'Opportunity details'}</h2>
            <div className="detail-row">
              <span>{vi ? 'Trợ cấp' : 'Compensation'}</span>
              <strong className="salary">{salary(j, locale)}</strong>
            </div>
            <div className="detail-row">
              <span>{t.workMode}</span>
              <strong>{j.workModeName ?? workModeLabel(j.workMode, locale)}</strong>
            </div>
            <div className="detail-row">
              <span>{vi ? 'Số lượng' : 'Openings'}</span>
              <strong>{j.quantity}</strong>
            </div>
            <div className="detail-row">
              <span>{t.deadline}</span>
              <strong>{j.expiresAt ? formatDate(j.expiresAt, vi ? 'vi' : 'en') : '—'}</strong>
            </div>
            <p className="text-sm mt-4">{j.address}</p>
            <Suspense
              fallback={
                <p role="status" className="mt-5">
                  {t.pending}
                </p>
              }
            >
              <JobActions
                job={{
                  id: j.id,
                  slug: j.slug,
                  title: j.title,
                  skills: j.skills,
                  isAcceptingApplications: j.isAcceptingApplications,
                }}
                locale={locale}
              />
            </Suspense>
          </aside>
        </div>
      </section>
      {j.isAcceptingApplications && (
        <div className="mobile-job-cta">
          <a className="btn btn-primary" href="#application-action">
            {t.apply} →
          </a>
        </div>
      )}
    </>
  );
}
