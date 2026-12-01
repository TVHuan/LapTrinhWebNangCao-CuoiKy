import { UserAvatar } from '@/features/account/user-avatar';
import { requireUser } from '@/lib/auth/require-user';
import { SiteHeader } from '@/components/layouts/public/site-header';
import { CandidateNav } from '@/components/layouts/candidate/candidate-nav';
import { logoutAction } from '@/features/auth/actions';
import type { Locale } from '@/lib/routes';
export const metadata = { robots: { index: false, follow: false } };
export default async function Layout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale = rawLocale as Locale;
  const { user } = await requireUser(['CANDIDATE'], locale);
  return (
    <>
      <SiteHeader locale={locale} user={user} />
      <div className="container">
        <div className="flex justify-between items-center pt-5 gap-4">
          <p className="text-sm flex gap-2 items-center">
            <UserAvatar url={user.avatarUrl} name={user.name} size={30} />
            {locale === 'vi' ? 'Xin chào' : 'Hello'}, <strong>{user.name}</strong>
          </p>
          <form action={logoutAction.bind(null, locale)}>
            <button className="text-link text-xs">
              {locale === 'vi' ? 'Đăng xuất' : 'Sign out'} ↗
            </button>
          </form>
        </div>
        <div className="workspace">
          <CandidateNav locale={locale} />
          <main id="main-content" className="workspace-content">
            {children}
          </main>
        </div>
      </div>
    </>
  );
}
