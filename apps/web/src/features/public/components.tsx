import Link from 'next/link';
import Image from 'next/image';
import './job-card.css';
import './company-card.css';
import { safeExternalUrl } from '@/lib/urls';
import { ArrowRight, Building2, Search, ArrowUpRight } from 'lucide-react';
import type { PublicJobListItem, PublicCompanyListItem, PaginationMeta } from '@ltwnc/shared';
import { SaveJobHeartButton } from '@/features/candidate/save-job-heart';
import { JobTitleWithPreview } from './job-title-preview';
import { dictionary } from '@/i18n/config';
import type { Locale } from '@/lib/routes';
import { companyInitials } from '@/lib/company-initials';
export function EmptyState({
  locale,
  message,
  hint,
}: {
  locale: Locale;
  message?: string;
  hint?: string;
}) {
  const t = dictionary(locale);
  return (
    <div className="empty-state">
      <span className="empty-icon">
        <Search size={26} />
      </span>
      <h3>{message ?? t.empty}</h3>
      <p>{hint ?? t.emptyHint}</p>
    </div>
  );
}
export function DataError({ locale }: { locale: Locale }) {
  const t = dictionary(locale);
  return (
    <div className="notice" role="status">
      <strong>{t.error}</strong>
      <p>
        {locale === 'vi'
          ? 'Dịch vụ hiện chưa sẵn sàng. Vui lòng tải lại trang sau ít phút.'
          : 'The service is currently unavailable. Please reload in a moment.'}
      </p>
    </div>
  );
}
export function salary(
  job: Pick<PublicJobListItem, 'isPaid' | 'salaryMin' | 'salaryMax' | 'currency'>,
  locale: Locale,
) {
  if (!job.isPaid || (job.salaryMin === null && job.salaryMax === null))
    return dictionary(locale).salary;
  const fmt = (n: number) =>
    new Intl.NumberFormat(locale === 'vi' ? 'vi-VN' : 'en-US', {
      notation: 'compact',
      maximumFractionDigits: 1,
    }).format(n);
  return `${job.salaryMin !== null ? fmt(job.salaryMin) : '…'} – ${job.salaryMax !== null ? fmt(job.salaryMax) : '…'} ${job.currency}`;
}
export function CompanyLogo({
  name,
  url,
  size = 47,
}: {
  name: string;
  url?: string | null;
  size?: number;
}) {
  const src = safeExternalUrl(url);
  return (
    <span
      className="company-logo"
      style={size === 47 ? undefined : { width: size, height: size }}
      aria-hidden="true"
    >
      {src ? (
        <Image src={src} width={size} height={size} unoptimized alt="" />
      ) : (
        companyInitials(name)
      )}
    </span>
  );
}
const WORK_MODE_LABELS: Record<Locale, Record<string, string>> = {
  vi: { ONSITE: 'Tại văn phòng', REMOTE: 'Từ xa', HYBRID: 'Kết hợp (Hybrid)' },
  en: { ONSITE: 'On-site', REMOTE: 'Remote', HYBRID: 'Hybrid' },
};
export function workModeLabel(mode: string, locale: Locale): string {
  return WORK_MODE_LABELS[locale]?.[mode] ?? mode;
}
export function JobCard({
  job,
  locale,
  initialSaved = false,
  children,
}: {
  job: PublicJobListItem;
  locale: Locale;
  initialSaved?: boolean;
  children?: React.ReactNode;
}) {
  const salaryText = salary(job, locale);
  const workModeText = job.workModeName ?? workModeLabel(job.workMode, locale);
  return (
    <article className="job-card">
      <div className="job-card-main">
        <CompanyLogo name={job.company.name} url={job.company.logoUrl} size={88} />
        <div className="job-card-heading">
          <JobTitleWithPreview
            job={job}
            locale={locale}
            salaryText={salaryText}
            workModeText={workModeText}
          />
          <Link
            className="company-name"
            href={`/${job.company.locale}/companies/${job.company.slug}`}
            title={job.company.name}
          >
            {job.company.name}
          </Link>
          <span className="job-card-work-mode">{workModeText}</span>
        </div>
      </div>
      <div className="job-card-summary">
        <div className="job-meta">
          <span className="salary">{salaryText}</span>
          <span>{job.location?.name ?? (locale === 'vi' ? 'Làm việc từ xa' : 'Remote')}</span>
        </div>
        <SaveJobHeartButton jobId={job.id} locale={locale} initialSaved={initialSaved} />
      </div>
      {children && <div className="job-card-extra">{children}</div>}
    </article>
  );
}

export function CompanyCard({
  company,
  locale,
}: {
  company: PublicCompanyListItem;
  locale: Locale;
}) {
  return (
    <Link className="company-card" href={`/${company.locale}/companies/${company.slug}`}>
      <div className="company-card-header">
        <CompanyLogo name={company.name} url={company.logoUrl} size={56} />
        <span className="company-card-industry" title={company.industry?.name}>
          {company.industry?.name ?? '—'}
        </span>
        <ArrowUpRight className="company-card-arrow" size={18} aria-hidden="true" />
      </div>
      <h3 title={company.name}>{company.name}</h3>
      <div className="company-card-details">
        <span className="company-card-location" title={company.location?.name}>
          <Building2 size={14} aria-hidden="true" />
          <span>{company.location?.name ?? '—'}</span>
        </span>
        <span className="company-card-vacancies">
          {company.openJobCount} {locale === 'vi' ? 'vị trí' : 'open positions'}
        </span>
      </div>
    </Link>
  );
}
export function Pagination({
  meta,
  base,
  query,
  locale,
}: {
  meta: PaginationMeta;
  base: string;
  query: Record<string, string | string[] | undefined>;
  locale: Locale;
}) {
  if (meta.totalPages < 2) return null;
  const url = (page: number) => {
    const p = new URLSearchParams();
    Object.entries(query).forEach(([k, v]) => {
      if (k !== 'page' && v) (Array.isArray(v) ? v : [v]).forEach((x) => p.append(k, x));
    });
    p.set('page', String(page));
    return `${base}?${p}`;
  };
  const t = dictionary(locale);
  return (
    <nav className="pagination" aria-label="Pagination">
      {meta.page > 1 ? (
        <Link className="btn btn-outline" href={url(meta.page - 1)}>
          {t.previous}
        </Link>
      ) : (
        <span />
      )}
      <span>
        {meta.page} / {meta.totalPages} · {meta.total} {locale === 'vi' ? 'kết quả' : 'results'}
      </span>
      {meta.page < meta.totalPages ? (
        <Link className="btn btn-outline" href={url(meta.page + 1)}>
          {t.next}
          <ArrowRight size={15} />
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}
