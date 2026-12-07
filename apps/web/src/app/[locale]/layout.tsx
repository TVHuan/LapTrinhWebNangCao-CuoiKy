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
    <LocaleProvider locale={locale}>
      <div lang={locale}>{children}</div>
    </LocaleProvider>
  );
}

// Locale is validated above. Disabling dynamicParams here also blocks new job slugs.
