import Link from 'next/link';
import { AuthForm } from '@/features/auth/components/auth-form';
import { googleAction } from '@/features/auth/actions';
import { dictionary } from '@/i18n/config';
import { first, type SearchQuery } from '@/features/public/query';
import type { Locale } from '@/lib/routes';
export default async function Login({
  params,
  searchParams,
}: {
  params: Promise<{ locale: Locale }>;
  searchParams: Promise<SearchQuery>;
}) {
  const { locale } = await params,
    q = await searchParams,
    t = dictionary(locale),
    vi = locale === 'vi';
  return (
    <div className="auth-form-wrap">
      <span className="eyebrow">{vi ? 'CHÀO MỪNG TRỞ LẠI' : 'WELCOME BACK'}</span>
      <h1>{t.login}</h1>
      <p>{vi ? 'Tiếp tục hành trình sự nghiệp của bạn.' : 'Continue your career journey.'}</p>
      {(q.error || q.expired) && (
        <div role="alert" className="feedback error">
          {vi
            ? 'Phiên đăng nhập hết hạn hoặc chưa đăng nhập được. Vui lòng thử lại.'
            : 'Your session expired or sign in failed. Please try again.'}
        </div>
      )}
      <AuthForm locale={locale} kind="login" returnTo={first(q.returnTo)} />
      {process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET && (
        <>
          <div className="divider">{vi ? 'hoặc' : 'or'}</div>
          <form action={googleAction.bind(null, locale)}>
            <button className="btn btn-outline">
              {vi ? 'Tiếp tục với Google' : 'Continue with Google'}
            </button>
          </form>
        </>
      )}
      <p className="form-foot">
        {vi ? 'Chưa có tài khoản?' : 'New here?'}{' '}
        <Link href={`/${locale}/register`}>{t.register}</Link>
      </p>
    </div>
  );
}

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  return { title: dictionary(locale).login };
}
