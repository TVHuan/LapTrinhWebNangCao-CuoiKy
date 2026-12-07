'use client';
import { createContext, useContext } from 'react';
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
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>;
}
export function useLocale() {
  const locale = useContext(LocaleContext);
  return { locale, t: dictionary(locale) };
}
