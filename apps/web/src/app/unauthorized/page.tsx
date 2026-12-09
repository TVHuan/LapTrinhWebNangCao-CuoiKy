import Link from 'next/link';
import { ShieldAlert } from 'lucide-react';

import type { Metadata } from 'next';

type Search = Promise<{ lang?: string }>;

const COPY = {
  vi: {
    title: 'Bạn không có quyền xem trang này',
    body: 'Tài khoản đang đăng nhập không có quyền truy cập khu vực này. Hãy đăng nhập bằng tài khoản phù hợp, hoặc quay về trang chủ.',
    login: 'Đăng nhập tài khoản khác',
    home: 'Về trang chủ',
  },
  en: {
    title: 'You do not have access to this page',
    body: 'The signed-in account cannot open this area. Sign in with the right account or go back home.',
    login: 'Sign in with another account',
    home: 'Back to home',
  },
} as const;

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Search;
}): Promise<Metadata> {
  const locale = (await searchParams).lang === 'en' ? 'en' : 'vi';
  return { title: COPY[locale].title, robots: { index: false, follow: false } };
}

export default async function UnauthorizedPage({ searchParams }: { searchParams: Search }) {
  const locale = (await searchParams).lang === 'en' ? 'en' : 'vi';
  const t = COPY[locale];
  return (
    <main id="main-content" className="container section" lang={locale}>
      <div className="empty-state status-page">
        <span className="status-icon" aria-hidden="true">
          <ShieldAlert size={26} />
        </span>
        <span className="eyebrow">403</span>
        <h1>{t.title}</h1>
        <p>{t.body}</p>
        <div className="form-actions justify-center">
          <Link href={`/${locale}/login`} className="btn btn-primary">
            {t.login}
          </Link>
          <Link href={`/${locale}`} className="btn btn-outline">
            {t.home}
          </Link>
        </div>
      </div>
    </main>
  );
}
