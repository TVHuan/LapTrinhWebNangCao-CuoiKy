import 'server-only';
import { getServerSession } from '@/lib/auth/session';
import { apiData } from '@/lib/api/server';
import { errorMessage } from '@/lib/api/errors';
import type { JobViewerContext } from '@ltwnc/shared';
import type { Locale } from '@/lib/routes';
export type JobContext = JobViewerContext;
export async function getJobContext(locale: Locale, slug: string): Promise<JobContext> {
  const session = await getServerSession();
  if (!session?.backend || session.error) return {};
  if (session.user.role !== 'CANDIDATE') return { role: session.user.role };
  try {
    return await apiData<JobContext>(`/me/jobs/${encodeURIComponent(slug)}/context`, {
      token: session.backend.accessToken,
      locale,
    });
  } catch (error) {
    return { role: 'CANDIDATE', error: errorMessage(error) };
  }
}
