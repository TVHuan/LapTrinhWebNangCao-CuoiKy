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
      {q.reset && (
        <div role="status" className="feedback">
          {vi
            ? 'Đã đặt mật khẩu mới. Hãy đăng nhập bằng mật khẩu vừa tạo.'
            : 'Your password has been reset. Sign in with your new password.'}
        </div>
      )}
      <AuthForm
        locale={locale}
        kind="login"
        returnTo={first(q.returnTo)}
        notice={
          q.reset
            ? undefined
            : q.error
              ? {
                  tone: 'error',
                  text: vi
                    ? 'Chưa đăng nhập được. Vui lòng thử lại.'
                    : 'Sign in failed. Please try again.',
                }
              : q.expired
                ? {
                    tone: 'info',
                    text: vi
                      ? 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại để tiếp tục.'
                      : 'Your session has expired. Please sign in again to continue.',
                  }
                : undefined
        }
      />
      <p className="forgot-link">
        <Link href={`/${locale}/forgot-password`}>
          {vi ? 'Quên mật khẩu?' : 'Forgot password?'}
        </Link>
      </p>
      {process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET && (
        <>
          <div className="divider">{vi ? 'hoặc' : 'or'}</div>
          <form action={googleAction.bind(null, locale)}>
            <button type="submit" className="btn btn-outline">
              <svg
                width="18"
                height="18"
                viewBox="0 0 18 18"
                aria-hidden="true"
                className="shrink-0"
              >
                <path
                  fill="#4285F4"
                  d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62Z"
                />
                <path
                  fill="#34A853"
                  d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.71H.96v2.33A9 9 0 0 0 9 18Z"
                />
                <path
                  fill="#FBBC05"
                  d="M3.97 10.71a5.4 5.4 0 0 1 0-3.42V4.96H.96a9 9 0 0 0 0 8.08l3.01-2.33Z"
                />
                <path
                  fill="#EA4335"
                  d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.59C13.46.89 11.43 0 9 0A9 9 0 0 0 .96 4.96l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58Z"
                />
              </svg>
              <span>{vi ? 'Tiếp tục với Google' : 'Continue with Google'}</span>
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
