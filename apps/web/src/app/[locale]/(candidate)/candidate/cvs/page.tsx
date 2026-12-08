import { redirect } from 'next/navigation';
import type { Locale } from '@/lib/routes';

export default async function LegacyCandidateCvsRedirect({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}) {
  const { locale } = await params;
  redirect(`/${locale}/cv`);
}
