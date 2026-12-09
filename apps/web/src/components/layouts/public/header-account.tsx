'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { ArrowUpRight, ChevronDown, LayoutDashboard, LogOut, UserRound } from 'lucide-react';
import { UserAvatar } from '@/features/account/user-avatar';
import { NotificationBell } from '@/features/notifications/components/notification-bell';
import { Spinner } from '@/components/ui/spinner';
import { buttonVariants } from '@/components/ui/button';
import { useHeaderUser } from './header-user-context';
import { roleHome, type Locale } from '@/lib/routes';
import { dictionary } from '@/i18n/config';

export function HeaderAccount({ locale }: { locale: Locale }) {
  const pathname = usePathname();
  const t = dictionary(locale);
  const vi = locale === 'vi';
  const { user: current, loading } = useHeaderUser();
  const [open, setOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  if (!current) {
    // Đang lấy user: giữ chỗ bằng đúng các nút khách nhưng ẩn, tránh nháy và xê dịch bố cục.
    return (
      <div
        className={loading ? 'invisible contents' : 'contents'}
        aria-hidden={loading || undefined}
      >
        <Link className="login-link" href={`/${locale}/login`}>
          {t.login}
        </Link>
        <Link
          className={buttonVariants({ variant: 'primary', className: 'desktop-cta' })}
          href={`/${locale}/register`}
        >
          {t.register}
          <ArrowUpRight size={16} />
        </Link>
      </div>
    );
  }

  const isCandidate = current.role === 'CANDIDATE';
  const accountHref = isCandidate
    ? `/${locale}/candidate`
    : `/${locale}/account?returnTo=${encodeURIComponent(
        pathname === `/${locale}/account` ? roleHome(current.role, locale) : pathname,
      )}`;

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'same-origin',
        cache: 'no-store',
      }).catch(() => undefined);
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign(`/${locale}`);
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <>
      <NotificationBell userId={current.id} locale={locale} role={current.role} compact />
      <div
        ref={wrapRef}
        className="relative"
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
      >
        <button
          type="button"
          aria-expanded={open}
          aria-haspopup="menu"
          onClick={() => setOpen((v) => !v)}
          className="login-link account-link inline-flex items-center gap-2 rounded-full py-1 pr-2 pl-1 transition hover:bg-[#ecf3ef]"
        >
          <UserAvatar url={current.avatarUrl} name={current.name} />
          <span className="max-w-[140px] truncate">{current.name}</span>
          <ChevronDown
            size={14}
            className={`text-[#62736f] transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
          />
        </button>

        {open && (
          <div className="absolute right-0 top-full z-50 pt-2">
            <div
              role="menu"
              className="w-56 overflow-hidden rounded-xl border border-[#e1e9e5] bg-white p-1.5 shadow-[0_14px_34px_rgba(15,23,42,0.12)]"
            >
              {!isCandidate && (
                <Link
                  role="menuitem"
                  href={roleHome(current.role, locale)}
                  prefetch={false}
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-[#172c29] transition hover:bg-[#ecf3ef] hover:text-[#0f5d4e]"
                >
                  <LayoutDashboard size={16} className="text-[#0f5d4e]" />
                  <span>{t.overview}</span>
                </Link>
              )}

              <Link
                role="menuitem"
                href={accountHref}
                prefetch={false}
                onClick={() => setOpen(false)}
                className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-[#172c29] transition hover:bg-[#ecf3ef] hover:text-[#0f5d4e]"
              >
                <UserRound size={16} className="text-[#0f5d4e]" />
                <span>{vi ? 'Tài khoản' : 'Account'}</span>
              </Link>

              <div className="my-1 border-t border-[#eef2f0]" />

              <button
                type="button"
                role="menuitem"
                disabled={loggingOut}
                onClick={() => void handleLogout()}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
              >
                {loggingOut ? <Spinner className="h-4 w-4 text-red-600" /> : <LogOut size={16} />}
                <span>
                  {loggingOut
                    ? vi
                      ? 'Đang đăng xuất...'
                      : 'Signing out...'
                    : vi
                      ? 'Đăng xuất'
                      : 'Sign out'}
                </span>
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
