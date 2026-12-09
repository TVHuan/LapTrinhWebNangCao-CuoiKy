import { dictionary } from '@/i18n/config';
import { JobLibrary } from '@/features/candidate/job-library';
import { SavedJobsRefresher } from '@/features/candidate/saved-jobs-refresher';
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
  return (
    <>
      <SavedJobsRefresher />
      <JobLibrary locale={locale} kind="saved-jobs" query={await searchParams} />
    </>
  );
}

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  return { title: dictionary(locale).saved };
}
