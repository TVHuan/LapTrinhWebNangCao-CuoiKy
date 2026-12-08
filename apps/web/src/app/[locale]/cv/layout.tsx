import { SiteHeader } from '@/components/layouts/public/site-header';
import { SiteFooter } from '@/components/layouts/public/site-footer';
import { isLocale } from '@/lib/routes';
import { notFound } from 'next/navigation';

export default async function CvLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return (
    <div className="flex min-h-screen flex-col bg-[#f4f7f6]">
      <SiteHeader locale={locale} />
      <main id="main" className="flex-1">
        {children}
      </main>
      <SiteFooter locale={locale} />
    </div>
  );
}
