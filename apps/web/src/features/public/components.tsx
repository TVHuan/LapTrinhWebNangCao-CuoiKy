import Link from 'next/link';
import Image from 'next/image';
import { safeExternalUrl } from '@/lib/urls';
import { ArrowRight, Building2, MapPin, Search, Banknote, ArrowUpRight } from 'lucide-react';
import type { PublicJobListItem, PublicCompanyListItem, PaginationMeta } from '@ltwnc/shared';
import { dictionary } from '@/i18n/config';
import type { Locale } from '@/lib/routes';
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
export function CompanyLogo({ name, url }: { name: string; url?: string | null }) {
  const src = safeExternalUrl(url);
  return (
    <span className="company-logo" aria-hidden="true">
      {src ? (
        <Image src={src} width={47} height={47} unoptimized alt="" />
      ) : (
        name.slice(0, 2).toUpperCase()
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
  children,
}: {
  job: PublicJobListItem;
  locale: Locale;
  children?: React.ReactNode;
}) {
  const t = dictionary(locale);
  return (
    <article className="job-card">
      <div className="job-card-top">
        <CompanyLogo name={job.company.name} url={job.company.logoUrl} />
        <span className="pill">{workModeLabel(job.workMode, locale)}</span>
      </div>
      <Link className="job-title" href={`/${job.locale}/jobs/${job.slug}`}>
        <h3>{job.title}</h3>
        <ArrowUpRight size={19} />
      </Link>
      <Link className="company-name" href={`/${job.company.locale}/companies/${job.company.slug}`}>
        {job.company.name}
      </Link>
      <div className="job-meta">
        <span>
          <MapPin size={15} />
          {job.location?.name ?? (locale === 'vi' ? 'Làm việc từ xa' : 'Remote')}
        </span>
        <span className="salary">
          <Banknote size={15} />
          {salary(job, locale)}
        </span>
      </div>
      <div className="tags">
        {job.skills.slice(0, 3).map((s) => (
          <span key={s.id}>{s.name}</span>
        ))}
        {job.skills.length > 3 && <span>+{job.skills.length - 3}</span>}
      </div>
      <div className="job-bottom">
        <span>
          {t.deadline}:{' '}
          {new Date(job.expiresAt).toLocaleDateString(locale === 'vi' ? 'vi-VN' : 'en-GB')}
        </span>
        {children ?? <ArrowRight size={17} />}
      </div>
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
      <CompanyLogo name={company.name} url={company.logoUrl} />
      <h3>{company.name}</h3>
      <p>{company.industry?.name ?? '—'}</p>
      <span>
        <Building2 size={15} />
        {company.location?.name ?? '—'}
      </span>
      <div className="company-card-bottom">
        {company.openJobCount} {locale === 'vi' ? 'vị trí đang tuyển' : 'open positions'}
        <ArrowUpRight size={17} />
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
