import Link from 'next/link';
import { ForgotPasswordForm } from '@/features/auth/components/password-reset-forms';
import type { Locale } from '@/lib/routes';

export default async function ForgotPassword({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const vi = locale === 'vi';
  return (
    <div className="auth-form-wrap">
      <h1>{vi ? 'Quên mật khẩu' : 'Forgot password'}</h1>
      <p>
        {vi
          ? 'Nhập email đã đăng ký, chúng tôi sẽ gửi link để bạn đặt mật khẩu mới.'
          : 'Enter the email you signed up with and we will send you a link to set a new password.'}
      </p>
      <ForgotPasswordForm locale={locale} />
      <p className="form-foot">
        <Link href={`/${locale}/login`}>{vi ? '← Quay lại đăng nhập' : '← Back to sign in'}</Link>
      </p>
    </div>
  );
}

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  return { title: locale === 'vi' ? 'Quên mật khẩu' : 'Forgot password', robots: { index: false } };
}
