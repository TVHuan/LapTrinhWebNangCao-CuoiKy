import { getMessages } from '@/i18n/server';
import { notFound } from 'next/navigation';
import { isLocale } from '@/lib/routes';
import { LocaleProvider } from '@/providers/locale-provider';
export function generateStaticParams() {
  return [{ locale: 'vi' }, { locale: 'en' }];
}
export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return (
    <LocaleProvider locale={locale} messages={await getMessages(locale)}>
      <div lang={locale}>{children}</div>
    </LocaleProvider>
  );
}

export const dynamicParams = false;
