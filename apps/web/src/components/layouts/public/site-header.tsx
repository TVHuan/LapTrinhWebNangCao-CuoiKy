import Link from 'next/link';
import { HeaderAccount } from './header-account';
import { CvNavMenu } from './cv-nav-menu';
import { getHeaderUser, type HeaderUser } from '@/features/auth/header-user';
import { MobileMenu } from './mobile-menu';
import { BriefcaseBusiness } from 'lucide-react';
import { dictionary } from '@/i18n/config';
import type { Locale } from '@/lib/routes';
export async function SiteHeader({ locale, user }: { locale: Locale; user?: HeaderUser | null }) {
  const t = dictionary(locale);
  const headerUser = user === undefined ? await getHeaderUser() : user;
  return (
    <header className="site-header">
      <div className="container header-inner">
        <Link href={`/${locale}`} className="brand" aria-label="InternPath">
          <span className="brand-mark">
            <BriefcaseBusiness size={21} />
          </span>
          intern<span>path</span>
          <i />
        </Link>
        <nav
          className="desktop-nav"
          aria-label={locale === 'vi' ? 'Điều hướng chính' : 'Main navigation'}
        >
          <Link href={`/${locale}/jobs`}>{t.jobs}</Link>
          <Link href={`/${locale}/companies`}>{t.companies}</Link>
          <CvNavMenu locale={locale} />
          <Link href={`/${locale}/candidate`}>
            {locale === 'vi' ? 'Dành cho ứng viên' : 'For candidates'}
          </Link>
        </nav>
        <div className="header-actions">
          <Link
            className="locale-link"
            href={`/${locale === 'vi' ? 'en' : 'vi'}`}
            lang={locale === 'vi' ? 'en' : 'vi'}
          >
            {locale === 'vi' ? 'EN' : 'VI'}
          </Link>
          <HeaderAccount locale={locale} initialUser={headerUser} />
          <MobileMenu locale={locale} />
        </div>
      </div>
    </header>
  );
}
