'use server';
import { auth } from '@/auth';
import { requireUser } from '@/lib/auth/require-user';
import { apiData } from '@/lib/api/server';
import { errorMessage } from '@/lib/api/errors';
import type { PublicJobDetail, CvFile, CandidateProfile, UserRole } from '@ltwnc/shared';
import type { Locale } from '@/lib/routes';
export type JobContext = {
  role?: UserRole;
  isSaved?: boolean;
  hasApplied?: boolean;
  canApply?: boolean;
  isAcceptingApplications?: boolean;
  matchScore?: number;
  matchedSkillIds?: string[];
  missingStep?: string;
  cvs?: CvFile[];
  error?: string;
};
export async function getJobContext(locale: Locale, slug: string): Promise<JobContext> {
  const session = await auth();
  if (!session?.user || session.error) return {};
  if (session.user.role !== 'CANDIDATE') return { role: session.user.role };
  const { token } = await requireUser(['CANDIDATE'], locale);
  try {
    const [job, cvs, profile] = await Promise.all([
      apiData<PublicJobDetail>(`/jobs/${encodeURIComponent(slug)}`, { token, locale }),
      apiData<CvFile[]>('/me/cvs', { token, locale }),
      apiData<CandidateProfile>('/me/profile', { token, locale }),
    ]);
    return {
      role: 'CANDIDATE',
      isSaved: job.isSaved,
      hasApplied: job.hasApplied,
      canApply: profile.completion.canApply,
      isAcceptingApplications: job.isAcceptingApplications,
      matchScore: job.matchScore,
      matchedSkillIds: job.matchedSkillIds,
      missingStep: profile.completion.missingRequired[0]?.toLowerCase(),
      cvs,
    };
  } catch (error) {
    return { role: 'CANDIDATE', error: errorMessage(error) };
  }
}
