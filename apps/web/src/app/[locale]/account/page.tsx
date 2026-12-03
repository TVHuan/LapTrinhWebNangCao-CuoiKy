import Link from 'next/link';
import { requireUser } from '@/lib/auth/require-user';
import { SiteHeader } from '@/components/layouts/public/site-header';
import { AccountForm } from '@/features/account/account-form';
import { roleHome, type Locale } from '@/lib/routes';
export const metadata = { robots: { index: false, follow: false } };
export default async function Account({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params,
    { user } = await requireUser(undefined, locale),
    vi = locale === 'vi';
  return (
    <>
      <SiteHeader locale={locale} user={user} />
      <main id="main-content" className="container section" style={{ maxWidth: 820 }}>
        <Link className="text-link mb-6" href={roleHome(user.role, locale)}>
          ← {vi ? 'Quay lại tổng quan' : 'Back to overview'}
        </Link>
        <h1 className="mb-7">{vi ? 'Cài đặt tài khoản' : 'Account settings'}</h1>
        <section className="panel">
          <h2>{vi ? 'Thông tin cá nhân' : 'Personal information'}</h2>
          <AccountForm locale={locale} kind="profile" user={user} />
        </section>
        <section className="panel">
          <h2>{vi ? 'Ảnh đại diện' : 'Profile picture'}</h2>
          <AccountForm locale={locale} kind="avatar" user={user} />
        </section>
        <section className="panel">
          <h2>{vi ? 'Bảo mật' : 'Security'}</h2>
          <AccountForm locale={locale} kind="password" user={user} />
        </section>
        <section className="panel">
          <h2>{vi ? 'Quản lý phiên đăng nhập' : 'Manage sessions'}</h2>
          <p className="text-sm mb-5">
            {vi
              ? 'Kết thúc mọi phiên đăng nhập, kể cả phiên trên thiết bị này.'
              : 'End all active sessions, including this device.'}
          </p>
          <AccountForm locale={locale} kind="logout-all" user={user} />
        </section>
      </main>
    </>
  );
}
