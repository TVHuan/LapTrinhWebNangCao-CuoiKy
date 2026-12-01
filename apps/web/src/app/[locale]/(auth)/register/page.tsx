import { dictionary } from '@/i18n/config';
import Link from 'next/link';
import { GraduationCap, Building2 } from 'lucide-react';
import type { Locale } from '@/lib/routes';
export default async function Register({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params,
    vi = locale === 'vi';
  return (
    <div className="auth-form-wrap">
      <span className="eyebrow">{vi ? 'CÙNG BẮT ĐẦU' : 'LET’S GET STARTED'}</span>
      <h1>{vi ? 'Bạn đến đây với vai trò nào?' : 'What brings you here?'}</h1>
      <p>{vi ? 'Chọn tài khoản phù hợp để bắt đầu.' : 'Choose your account to get started.'}</p>
      <Link className="choice-card" href={`/${locale}/register/candidate`}>
        <GraduationCap className="mb-4 text-emerald-700" />
        <h2>{vi ? 'Tôi đang tìm cơ hội thực tập' : 'I’m looking for an internship'} ↗</h2>
        <p>
          {vi
            ? 'Tạo hồ sơ, tìm việc phù hợp và theo dõi đơn ứng tuyển.'
            : 'Build your profile, find opportunities and track applications.'}
        </p>
      </Link>
      <Link className="choice-card" href={`/${locale}/register/recruiter`}>
        <Building2 className="mb-4 text-emerald-700" />
        <h2>{vi ? 'Tôi muốn tuyển thực tập sinh' : 'I’m hiring interns'} ↗</h2>
        <p>
          {vi
            ? 'Giới thiệu công ty và kết nối với ứng viên.'
            : 'Introduce your team and connect with candidates.'}
        </p>
      </Link>
    </div>
  );
}

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  return { title: dictionary(locale).register };
}
