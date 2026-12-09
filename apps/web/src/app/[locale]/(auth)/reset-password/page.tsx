import Link from 'next/link';
import { ResetPasswordForm } from '@/features/auth/components/password-reset-forms';
import { first, type SearchQuery } from '@/features/public/query';
import type { Locale } from '@/lib/routes';

export default async function ResetPassword({
  params,
  searchParams,
}: {
  params: Promise<{ locale: Locale }>;
  searchParams: Promise<SearchQuery>;
}) {
  const { locale } = await params;
  const token = first((await searchParams).token) ?? '';
  const vi = locale === 'vi';
  return (
    <div className="auth-form-wrap">
      <h1>{vi ? 'Đặt mật khẩu mới' : 'Set a new password'}</h1>
      {token ? (
        <>
          <p>
            {vi
              ? 'Sau khi đặt lại, bạn sẽ được đăng xuất khỏi mọi thiết bị và đăng nhập lại bằng mật khẩu mới.'
              : 'After resetting, you will be signed out everywhere and can sign in with the new password.'}
          </p>
          <ResetPasswordForm locale={locale} token={token} />
        </>
      ) : (
        <div className="feedback error" role="alert">
          {vi ? 'Link không đầy đủ hoặc đã hỏng. ' : 'This link is incomplete. '}
          <Link href={`/${locale}/forgot-password`} className="underline">
            {vi ? 'Gửi link mới' : 'Send a new link'}
          </Link>
        </div>
      )}
      <p className="form-foot">
        <Link href={`/${locale}/login`}>{vi ? '← Quay lại đăng nhập' : '← Back to sign in'}</Link>
      </p>
    </div>
  );
}

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  return {
    title: locale === 'vi' ? 'Đặt mật khẩu mới' : 'Set a new password',
    robots: { index: false },
    // Token nằm trong URL: không gửi URL này sang trang khác qua Referer.
    referrer: 'no-referrer' as const,
  };
}
