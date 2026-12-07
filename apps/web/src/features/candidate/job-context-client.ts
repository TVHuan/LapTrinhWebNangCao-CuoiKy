import type { JobViewerContext } from '@ltwnc/shared';
import type { Locale } from '@/lib/routes';
export async function fetchJobContext(locale: Locale, slug: string): Promise<JobViewerContext> {
  const response = await fetch(`/api/job-context?${new URLSearchParams({ lang: locale, slug })}`, {
    cache: 'no-store',
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok)
    throw new Error(
      locale === 'vi'
        ? 'Không tải được trạng thái ứng tuyển.'
        : 'Unable to load application status.',
    );
  return response.json() as Promise<JobViewerContext>;
}
