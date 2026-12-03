import Link from 'next/link';
import type { Locale } from '@/lib/routes';
export function SiteFooter({ locale }: { locale: Locale }) {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div>
          <Link className="brand" href={`/${locale}`}>
            intern<span>path</span>
            <i />
          </Link>
          <p>
            {locale === 'vi'
              ? 'Bước đầu sự nghiệp. Vững bước tương lai.'
              : 'Your first step. A world of possibility.'}
          </p>
        </div>
        <div>
          <Link href={`/${locale}/jobs`}>
            {locale === 'vi' ? 'Tìm việc thực tập' : 'Find internships'}
          </Link>
          <Link href={`/${locale}/register/recruiter`}>
            {locale === 'vi' ? 'Dành cho doanh nghiệp' : 'For employers'}
          </Link>
        </div>
        <small>© 2026 InternPath</small>
      </div>
    </footer>
  );
}
