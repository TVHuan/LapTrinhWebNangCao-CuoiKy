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
  // Giữ <html lang> đúng khi chuyển ngôn ngữ phía client (layout gốc không re-render).
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>;
}
export function useLocale() {
  const locale = useContext(LocaleContext);
  return { locale, t: dictionary(locale) };
}
