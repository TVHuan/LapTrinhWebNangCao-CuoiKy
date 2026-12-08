'use client';

import {
  Briefcase,
  BriefcaseBusiness,
  Building2,
  Tags,
  LayoutDashboard,
  LogOut,
  Menu,
  Sparkles,
  User,
  Users,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

import { Role } from '@ltwnc/shared/client';

import { logoutAction } from '@/features/auth/actions';
import { Spinner } from '@/components/ui/spinner';
import { NotificationBell } from '@/features/notifications/components/notification-bell';
import enAdmin from '@/messages/en/admin.json';
import enRecruiter from '@/messages/en/recruiter.json';
import viAdmin from '@/messages/vi/admin.json';
import enUi from '@/messages/en/ui.json';
import viRecruiter from '@/messages/vi/recruiter.json';
import viUi from '@/messages/vi/ui.json';

import type { Locale, UserRole } from '@ltwnc/shared';
import type { ReactNode } from 'react';

export interface BackofficeShellUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface BackofficeShellProps {
  locale: Locale;
  user: BackofficeShellUser;
  children: ReactNode;
}

interface NavItem {
  href: string;
  label: string;
  icon: ReactNode;
  exact?: boolean;
}

export function BackofficeShell({ locale, user, children }: BackofficeShellProps) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [logoutPending, setLogoutPending] = useState(false);

  const recruiterNav = (locale === 'en' ? enRecruiter : viRecruiter).nav;
  const adminNav = (locale === 'en' ? enAdmin : viAdmin).nav;
  const ui = locale === 'en' ? enUi : viUi;
  const roleLabels = (locale === 'en' ? enAdmin : viAdmin).roles;
  const recruiterMsg = locale === 'en' ? enRecruiter : viRecruiter;
  const otherLocale: Locale = locale === 'vi' ? 'en' : 'vi';
  const switchedPath = pathname.replace(/^\/(vi|en)(?=\/|$)/, `/${otherLocale}`);

  const navItems: NavItem[] =
    user.role === Role.ADMIN
      ? [
          {
            href: `/${locale}/admin`,
            label: adminNav.dashboard,
            icon: <LayoutDashboard className="h-4 w-4" />,
            exact: true,
          },
          {
            href: `/${locale}/admin/companies`,
            label: adminNav.companies,
            icon: <Building2 className="h-4 w-4" />,
          },
          {
            href: `/${locale}/admin/jobs`,
            label: adminNav.jobs,
            icon: <Briefcase className="h-4 w-4" />,
          },
          {
            href: `/${locale}/admin/users`,
            label: adminNav.users,
            icon: <Users className="h-4 w-4" />,
          },
          {
            href: `/${locale}/admin/catalogs`,
            label: locale === 'vi' ? 'Danh mục' : 'Catalogs',
            icon: <Tags className="h-4 w-4" />,
          },
          {
            href: `/${locale}/admin/ai-settings`,
            label: locale === 'vi' ? 'Cài đặt AI' : 'AI Settings',
            icon: <Sparkles className="h-4 w-4" />,
          },
        ]
      : [
          {
            href: `/${locale}/recruiter`,
            label: recruiterNav.dashboard,
            icon: <LayoutDashboard className="h-4 w-4" />,
            exact: true,
          },
          {
            href: `/${locale}/recruiter/company`,
            label: recruiterNav.company,
            icon: <Building2 className="h-4 w-4" />,
          },
          {
            href: `/${locale}/recruiter/jobs`,
            label: recruiterNav.jobs,
            icon: <Briefcase className="h-4 w-4" />,
          },
        ];

  const breadcrumbs = buildBreadcrumbs(pathname, navItems, {
    newJob: recruiterMsg.jobs.create,
    editJob: recruiterMsg.jobs.edit,
    jobApplications: recruiterMsg.applications.title,
    applicationDetail: recruiterMsg.applications.detailTitle,
  });

  useEffect(() => {
    if (!drawerOpen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setDrawerOpen(false);
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen]);

  async function handleLogout() {
    // Revoke backend refresh token and expire all Auth.js cookies via dedicated Route Handler
    // (outside proxy.ts) in addition to logoutAction, then hard-navigate to clear client cache.
    setLogoutPending(true);
    try {
      const actionPromise = logoutAction(locale);
      const apiLogout =
        typeof fetch === 'function'
          ? fetch('/api/auth/logout', {
              method: 'POST',
              credentials: 'same-origin',
              cache: 'no-store',
            }).catch(() => undefined)
          : Promise.resolve();
      await Promise.allSettled([apiLogout, actionPromise]);
      if (typeof window !== 'undefined' && process.env.NODE_ENV !== 'test') {
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.assign(`/${locale}`);
      }
    } finally {
      setLogoutPending(false);
    }
  }

  const sidebarContent = (
    <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-hidden p-4">
      <div className="min-h-0 flex-1 space-y-6 overflow-y-auto overscroll-y-contain">
        <div className="space-y-2 px-2">
          <Link
            href={`/${locale}/${user.role === Role.ADMIN ? 'admin' : 'recruiter'}`}
            className="inline-flex items-center text-[22px] font-extrabold tracking-tight text-[#172c29]"
          >
            <span className="mr-2.5 grid h-8 w-8 place-items-center rounded-[10px] bg-[#087f6b] text-white">
              <BriefcaseBusiness className="h-4 w-4" aria-hidden="true" />
            </span>
            intern<span className="text-[#087f6b]">path</span>
            <span className="ml-1 mt-3 h-1.5 w-1.5 rounded-full bg-[#b9d759]" aria-hidden="true" />
          </Link>
          <div>
            <span className="inline-block rounded-md bg-[#edf5ef] px-2.5 py-0.5 text-[11px] font-semibold text-[#28644b]">
              {roleLabels[user.role]}
            </span>
          </div>
        </div>

        <nav aria-label={ui.backofficeNav} className="space-y-1">
          {navItems.map((item) => {
            const active = item.exact
              ? pathname === item.href
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setDrawerOpen(false)}
                aria-current={active ? 'page' : undefined}
                className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-[13px] transition ${
                  active
                    ? 'bg-[#e9f4ed] font-semibold text-[#087f6b]'
                    : 'text-[#52675c] hover:bg-[#edf7f3] hover:text-[#087f6b]'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="mt-auto shrink-0 space-y-1 border-t border-[#e1e9e5] pt-4">
        <Link
          href={`/${locale}/account?returnTo=${encodeURIComponent(
            `/${locale}/${user.role === Role.ADMIN ? 'admin' : 'recruiter'}`,
          )}`}
          onClick={() => setDrawerOpen(false)}
          className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] text-[#52675c] hover:bg-[#edf7f3] hover:text-[#087f6b]"
        >
          <User className="h-4 w-4" />
          <span>{user.role === Role.ADMIN ? adminNav.account : recruiterNav.account}</span>
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          disabled={logoutPending}
          aria-busy={logoutPending}
          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] text-[#a22e22] hover:bg-[#fff3f1]"
        >
          {logoutPending ? (
            <Spinner
              className="text-[#a22e22]"
              label={locale === 'vi' ? 'Đang đăng xuất' : 'Signing out'}
            />
          ) : (
            <LogOut className="h-4 w-4" />
          )}
          <span>
            {logoutPending
              ? locale === 'vi'
                ? 'Đang đăng xuất...'
                : 'Signing out...'
              : user.role === Role.ADMIN
                ? adminNav.logout
                : recruiterNav.logout}
          </span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#fbfcfb] text-[#172c29]">
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col self-start border-r border-[#e1e9e5] bg-white lg:flex">
        {sidebarContent}
      </aside>

      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label={ui.mobileNav}
        >
          <div className="fixed inset-0 bg-[#0c251e]/50" onClick={() => setDrawerOpen(false)} />
          <aside className="relative z-10 flex h-full min-h-0 w-64 flex-col bg-white shadow-xl">
            <div className="flex shrink-0 justify-end p-2">
              <button
                type="button"
                aria-label={ui.closeMenu}
                onClick={() => setDrawerOpen(false)}
                className="rounded-lg p-2 text-[#172c29] hover:bg-[#edf7f3]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {sidebarContent}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#e1e9e5] bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label={ui.openMenu}
              onClick={() => setDrawerOpen(true)}
              className="rounded-lg p-2 text-[#172c29] hover:bg-[#edf7f3] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="text-sm font-medium text-[#172c29]">
              {user.name} <span className="text-xs text-[#62736f]">({roleLabels[user.role]})</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href={switchedPath || `/${otherLocale}`}
              lang={otherLocale}
              className="border-r border-[#e1e9e5] pr-3 text-xs font-semibold text-[#172c29] hover:text-[#087f6b]"
            >
              {otherLocale.toUpperCase()}
            </Link>
            <NotificationBell userId={user.id} locale={locale} role={user.role} compact />
          </div>
        </header>

        <main id="main-content" className="min-w-0 flex-1 p-4 sm:p-6">
          {breadcrumbs.length > 1 && (
            <nav aria-label={ui.breadcrumb} className="mb-4 text-xs text-[#62736f]">
              <ol className="flex flex-wrap items-center gap-1.5">
                {breadcrumbs.map((crumb, index) => {
                  const last = index === breadcrumbs.length - 1;
                  return (
                    <li key={`${crumb.label}-${index}`} className="flex items-center gap-1.5">
                      {last || !crumb.href ? (
                        <span
                          aria-current={last ? 'page' : undefined}
                          className="font-medium text-[#172c29]"
                        >
                          {crumb.label}
                        </span>
                      ) : (
                        <Link href={crumb.href} className="hover:text-[#087f6b]">
                          {crumb.label}
                        </Link>
                      )}
                      {!last && <span aria-hidden="true">/</span>}
                    </li>
                  );
                })}
              </ol>
            </nav>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}

export interface Breadcrumb {
  label: string;
  href?: string;
}

export interface BreadcrumbLabels {
  newJob: string;
  editJob: string;
  jobApplications: string;
  applicationDetail: string;
}

/**
 * Builds breadcrumbs from the role navigation: home → section → sub page.
 * Only routes that exist in the backoffice are linked.
 */
export function buildBreadcrumbs(
  pathname: string,
  navItems: ReadonlyArray<Pick<NavItem, 'href' | 'label' | 'exact'>>,
  labels: BreadcrumbLabels,
): Breadcrumb[] {
  const home = navItems.find((item) => item.exact) ?? navItems[0];
  if (!home) return [];
  const crumbs: Breadcrumb[] = [{ label: home.label, href: home.href }];
  if (pathname === home.href) return crumbs;

  const section = navItems
    .filter((item) => !item.exact && pathname.startsWith(item.href))
    .sort((a, b) => b.href.length - a.href.length)[0];
  // Application detail lives under /recruiter/applications but belongs to the jobs section.
  const jobsSection = navItems.find((item) => item.href.endsWith('/recruiter/jobs'));
  const parent =
    section ?? (/\/recruiter\/applications\//.test(pathname) ? jobsSection : undefined);
  if (parent) crumbs.push({ label: parent.label, href: parent.href });

  let sub: string | undefined;
  if (/\/recruiter\/jobs\/new$/.test(pathname)) sub = labels.newJob;
  else if (/\/recruiter\/jobs\/[^/]+\/edit$/.test(pathname)) sub = labels.editJob;
  else if (/\/recruiter\/jobs\/[^/]+\/applications$/.test(pathname)) sub = labels.jobApplications;
  else if (/\/recruiter\/applications\/[^/]+$/.test(pathname)) sub = labels.applicationDetail;
  if (sub) crumbs.push({ label: sub });
  return crumbs;
}
