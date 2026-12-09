import Link from 'next/link';
import { BrandLogo } from '@/components/ui/brand-logo';
import type { Locale } from '@/lib/routes';
export function SiteFooter({ locale }: { locale: Locale }) {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div>
          <Link className="brand" href={`/${locale}`} aria-label="Internpath">
            <BrandLogo size="sm" />
          </Link>
          <p>
            {locale === 'vi'
              ? 'Bước đầu sự nghiệp. Vững bước tương lai.'
              : 'Your first step. A world of possibility.'}
          </p>
        </div>
        <div className="footer-links">
          <Link href={`/${locale}/jobs`}>
            {locale === 'vi' ? 'Tìm việc thực tập' : 'Find internships'}
          </Link>
          <Link href={`/${locale}/companies`}>{locale === 'vi' ? 'Công ty' : 'Companies'}</Link>
          <Link href={`/${locale}/cv/templates`}>
            {locale === 'vi' ? 'Mẫu CV' : 'CV Templates'}
          </Link>
          <Link href={`/${locale}/register/recruiter`}>
            {locale === 'vi' ? 'Dành cho doanh nghiệp' : 'For employers'}
          </Link>
        </div>
        <small>© 2026 Internpath</small>
      </div>
    </footer>
  );
}
