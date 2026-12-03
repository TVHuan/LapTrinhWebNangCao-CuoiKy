'use client';
import { createContext, useContext } from 'react';
import type { Locale } from '@/lib/routes';
import type { MessageTree } from '@/i18n/server';
import { dictionary } from '@/i18n/config';
const LocaleContext = createContext<{ locale: Locale; messages: Record<string, MessageTree> }>({
  locale: 'vi',
  messages: {},
});
export function LocaleProvider({
  locale,
  children,
  messages = {},
}: {
  locale: Locale;
  children: React.ReactNode;
  messages?: Record<string, MessageTree>;
}) {
  return <LocaleContext.Provider value={{ locale, messages }}>{children}</LocaleContext.Provider>;
}
export function useLocale() {
  const { locale, messages } = useContext(LocaleContext);
  return { locale, t: dictionary(locale), messages };
}
