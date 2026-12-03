import { SiteHeader } from '@/components/layouts/public/site-header';
import { SiteFooter } from '@/components/layouts/public/site-footer';
import type { Locale } from '@/lib/routes';
export default async function Layout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale = rawLocale as Locale;
  return (
    <>
      <SiteHeader locale={locale} />
      <main id="main-content">{children}</main>
      <SiteFooter locale={locale} />
    </>
  );
}
