import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AuthForm } from '@/features/auth/components/auth-form';
import type { Locale } from '@/lib/routes';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: Locale; kind: string }>;
}) {
  const { locale, kind } = await params;
  const vi = locale === 'vi';
  if (kind === 'recruiter') return { title: vi ? 'Đăng ký nhà tuyển dụng' : 'Employer sign up' };
  if (kind === 'candidate') return { title: vi ? 'Đăng ký ứng viên' : 'Candidate sign up' };
  return {};
}

export default async function Register({
  params,
}: {
  params: Promise<{ locale: Locale; kind: string }>;
}) {
  const { locale, kind } = await params;
  if (kind !== 'candidate' && kind !== 'recruiter') notFound();
  const vi = locale === 'vi';
  return (
    <div className="auth-form-wrap">
      <span className="eyebrow">{vi ? 'TẠO TÀI KHOẢN' : 'CREATE YOUR ACCOUNT'}</span>
      <h1>
        {kind === 'candidate'
          ? vi
            ? 'Sẵn sàng cho cơ hội mới?'
            : 'Ready for your next step?'
          : vi
            ? 'Kết nối với tài năng trẻ'
            : 'Connect with emerging talent'}
      </h1>
      <p>{vi ? 'Điền thông tin để bắt đầu.' : 'A few details to get you started.'}</p>
      <AuthForm locale={locale} kind={kind} />
      <p className="form-foot">
        {vi ? 'Đã có tài khoản?' : 'Already have an account?'}{' '}
        <Link href={`/${locale}/login`}>{vi ? 'Đăng nhập' : 'Sign in'}</Link>
      </p>
    </div>
  );
}
