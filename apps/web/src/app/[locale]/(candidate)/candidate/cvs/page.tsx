import { redirect } from 'next/navigation';
import type { Locale } from '@/lib/routes';

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  return {
    title: locale === 'en' ? 'My CVs' : 'Quản lý CV',
    robots: { index: false, follow: false },
  };
}

export default async function LegacyCandidateCvsRedirect({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}) {
  const { locale } = await params;
  redirect(`/${locale}/cv`);
}
