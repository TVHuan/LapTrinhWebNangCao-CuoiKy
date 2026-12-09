import { UserAvatar } from '@/features/account/user-avatar';
import { requireVerifiedUser } from '@/lib/auth/require-user';
import { SiteHeader } from '@/components/layouts/public/site-header';
import { CandidateNav } from '@/components/layouts/candidate/candidate-nav';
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
  const { user } = await requireVerifiedUser(['CANDIDATE'], locale);
  return (
    <>
      <SiteHeader locale={locale} user={user} />
      <div className="container">
        <div className="workspace">
          <aside className="candidate-sidebar">
            <p className="mb-4 flex items-center gap-2 text-sm">
              <UserAvatar url={user.avatarUrl} name={user.name} size={30} />
              <span className="truncate">
                {locale === 'vi' ? 'Xin chào' : 'Hello'}, <strong>{user.name}</strong>
              </span>
            </p>
            <CandidateNav locale={locale} />
          </aside>
          <main id="main-content" className="workspace-content">
            {children}
          </main>
        </div>
      </div>
    </>
  );
}
