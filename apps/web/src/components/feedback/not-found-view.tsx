'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Compass } from 'lucide-react';

import type { Locale } from '@/lib/routes';

/** Ngôn ngữ lấy từ đường dẫn (/vi/..., /en/...); trang 404 không nhận được params. */
export function localeFromPath(pathname: string | null | undefined): Locale {
  return pathname?.startsWith('/en') ? 'en' : 'vi';
}

const COPY = {
  page: {
    vi: {
      title: 'Không tìm thấy trang',
      body: 'Trang bạn tìm có thể đã bị gỡ, đổi địa chỉ hoặc chưa từng tồn tại.',
      cta: 'Về trang chủ',
      second: 'Tìm việc thực tập',
    },
    en: {
      title: 'Page not found',
      body: 'The page may have been removed, moved, or never existed.',
      cta: 'Back to home',
      second: 'Browse internships',
    },
  },
  cv: {
    vi: {
      title: 'Không tìm thấy CV',
      body: 'CV này không tồn tại hoặc không thuộc tài khoản của bạn.',
      cta: 'Về Quản lý CV',
      second: 'Về trang chủ',
    },
    en: {
      title: 'CV not found',
      body: 'This CV does not exist or does not belong to your account.',
      cta: 'Back to CV Studio',
      second: 'Back to home',
    },
  },
} as const;

export function NotFoundView({ kind = 'page' }: { kind?: keyof typeof COPY }) {
  const locale = localeFromPath(usePathname());
  const t = COPY[kind][locale];
  const primary = kind === 'cv' ? `/${locale}/cv` : `/${locale}`;
  const secondary = kind === 'cv' ? `/${locale}` : `/${locale}/jobs`;
  return (
    <div className="container section" lang={locale}>
      <div className="empty-state status-page">
        <span className="status-icon" aria-hidden="true">
          <Compass size={26} />
        </span>
        <span className="eyebrow">404</span>
        <h1>{t.title}</h1>
        <p>{t.body}</p>
        <div className="form-actions justify-center">
          <Link className="btn btn-primary" href={primary}>
            {t.cta}
          </Link>
          <Link className="btn btn-outline" href={secondary}>
            {t.second}
          </Link>
        </div>
      </div>
    </div>
  );
}
