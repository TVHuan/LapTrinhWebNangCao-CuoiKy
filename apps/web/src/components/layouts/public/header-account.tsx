'use client';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { UserAvatar } from '@/features/account/user-avatar';
import { NotificationBell } from '@/features/notifications/components/notification-bell';
import type { HeaderUser } from '@/features/auth/header-user';
import { roleHome, type Locale } from '@/lib/routes';
import { dictionary } from '@/i18n/config';
export function HeaderAccount({
  locale,
  initialUser,
}: {
  locale: Locale;
  initialUser: HeaderUser | null;
}) {
  const pathname = usePathname();
  const t = dictionary(locale);
  const current = initialUser;
  const accountReturnTo =
    pathname === `/${locale}/account` ? roleHome(current?.role ?? 'CANDIDATE', locale) : pathname;
  return current ? (
    <>
      <NotificationBell userId={current.id} locale={locale} role={current.role} compact />
      <Link
        className="login-link account-link"
        href={`/${locale}/account?returnTo=${encodeURIComponent(accountReturnTo)}`}
      >
        <UserAvatar url={current.avatarUrl} name={current.name} />
        <span>{current.name}</span>
      </Link>
      <Link className="btn btn-primary desktop-cta" href={roleHome(current.role, locale)}>
        {t.overview}
        <ArrowUpRight size={16} />
      </Link>
    </>
  ) : (
    <>
      <Link className="login-link" href={`/${locale}/login`}>
        {t.login}
      </Link>
      <Link className="btn btn-primary desktop-cta" href={`/${locale}/register`}>
        {t.register}
        <ArrowUpRight size={16} />
      </Link>
    </>
  );
}
