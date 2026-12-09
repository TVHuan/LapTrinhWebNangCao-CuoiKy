'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';

import type { Locale } from '@/lib/routes';

/** Đường dẫn cùng trang ở ngôn ngữ kia; slug sai ngôn ngữ được proxy chuyển về slug chuẩn. */
export function switchLocalePath(pathname: string, search: string, target: Locale) {
  const rest = pathname.replace(/^\/(vi|en)(?=\/|$)/, '');
  return `/${target}${rest}${search ? `?${search}` : ''}`;
}

export function LocaleSwitch({ locale }: { locale: Locale }) {
  const pathname = usePathname() ?? `/${locale}`;
  const search = useSearchParams()?.toString() ?? '';
  const target: Locale = locale === 'vi' ? 'en' : 'vi';
  return (
    <Link
      className="locale-link"
      href={switchLocalePath(pathname, search, target)}
      lang={target}
      hrefLang={target}
    >
      {/* Tên đọc cho trình đọc màn hình phải chứa chữ hiển thị ("EN"/"VI"). */}
      {target.toUpperCase()}
      <span className="sr-only">
        {locale === 'vi' ? ' – Switch to English' : ' – Chuyển sang tiếng Việt'}
      </span>
    </Link>
  );
}
