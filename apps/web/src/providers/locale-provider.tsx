'use client';
import { createContext, useContext, useEffect } from 'react';
import type { Locale } from '@/lib/routes';
import { dictionary } from '@/i18n/config';
const LocaleContext = createContext<Locale>('vi');
export function LocaleProvider({
  locale,
  children,
}: {
  locale: Locale;
  children: React.ReactNode;
}) {
  // <html> nằm ở layout gốc dùng chung nên không biết ngôn ngữ; nội dung đã có lang từ SSR
  // (thẻ div bọc trang), còn <html lang> được đặt ở đây và khi chuyển ngôn ngữ phía client.
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>;
}
export function useLocale() {
  const locale = useContext(LocaleContext);
  return { locale, t: dictionary(locale) };
}
