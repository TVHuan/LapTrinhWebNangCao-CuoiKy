import Link from 'next/link';
import { Suspense } from 'react';
import { LocaleSwitch } from './locale-switch';
import { HeaderAccount } from './header-account';
import { CvNavMenu } from './cv-nav-menu';
import { JobsNavMenu } from './jobs-nav-menu';
import { CompaniesNavMenu } from './companies-nav-menu';
import { getHeaderUser, type HeaderUser } from '@/features/auth/header-user';
import { getMeta } from '@/lib/api/meta';
import { MobileMenu } from './mobile-menu';
import { BrandLogo } from '@/components/ui/brand-logo';
import type { Locale } from '@/lib/routes';
export async function SiteHeader({ locale, user }: { locale: Locale; user?: HeaderUser | null }) {
  const [headerUser, meta] = await Promise.all([
    user === undefined ? getHeaderUser() : Promise.resolve(user),
    getMeta(locale, ['industries', 'locations', 'skills', 'positions']).catch(() => null),
  ]);
  const industries = meta?.industries ?? [];
  const locations = meta?.locations ?? [];
  const skills = meta?.skills ?? [];
  const positions = meta?.positions ?? [];
  const brandHref =
    headerUser?.role === 'ADMIN'
      ? `/${locale}/admin`
      : headerUser?.role === 'RECRUITER'
        ? `/${locale}/recruiter`
        : `/${locale}`;
  return (
    <header className="site-header">
      <div className="container header-inner">
        <Link href={brandHref} className="brand" aria-label="Internpath">
          <BrandLogo size="md" />
        </Link>
        <nav
          className="desktop-nav"
          aria-label={locale === 'vi' ? 'Điều hướng chính' : 'Main navigation'}
        >
          <JobsNavMenu
            locale={locale}
            industries={industries}
            locations={locations}
            skills={skills}
            positions={positions}
          />
          <CompaniesNavMenu locale={locale} industries={industries} locations={locations} />
          <CvNavMenu locale={locale} />
          <Link
            href={`/${locale}/candidate`}
            className="inline-flex items-center rounded-lg px-2.5 py-2 text-[15px] font-semibold text-[#212529] transition-colors hover:bg-emerald-50/60 hover:text-emerald-700"
          >
            {locale === 'vi' ? 'Dành cho ứng viên' : 'For candidates'}
          </Link>
        </nav>
        <div className="header-actions">
          <Suspense
            fallback={
              <Link className="locale-link" href={`/${locale === 'vi' ? 'en' : 'vi'}`}>
                {locale === 'vi' ? 'EN' : 'VI'}
              </Link>
            }
          >
            <LocaleSwitch locale={locale} />
          </Suspense>
          <HeaderAccount locale={locale} initialUser={headerUser} />
          <MobileMenu locale={locale} />
        </div>
      </div>
    </header>
  );
}
