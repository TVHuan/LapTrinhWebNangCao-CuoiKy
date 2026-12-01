import { dictionary } from '@/i18n/config';
import { JobLibrary } from '@/features/candidate/job-library';
import type { Locale } from '@/lib/routes';
import type { SearchQuery } from '@/features/public/query';
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ locale: Locale }>;
  searchParams: Promise<SearchQuery>;
}) {
  const { locale } = await params;
  return <JobLibrary locale={locale} kind="recommended-jobs" query={await searchParams} />;
}

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  return { title: dictionary(locale).recommended };
}
