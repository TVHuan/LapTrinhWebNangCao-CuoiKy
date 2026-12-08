'use server';

import type {
  CvReviewResult,
  EvaluateCvRequest,
  EvaluateJobMatchRequest,
  JobMatchEvaluationResult,
} from '@ltwnc/shared';
import { requireUser } from '@/lib/auth/require-user';
import { apiData } from '@/lib/api/server';
import { errorMessage } from '@/lib/api/errors';
import type { Locale } from '@/lib/routes';

export type AiActionResult<T> = { ok: true; data: T } | { ok: false; error: string };

export async function evaluateCvAction(
  locale: Locale,
  payload: EvaluateCvRequest,
): Promise<AiActionResult<CvReviewResult>> {
  try {
    const { token } = await requireUser(['CANDIDATE'], locale);
    const data = await apiData<CvReviewResult>('/ai/evaluate-cv', {
      method: 'POST',
      body: payload,
      token,
      locale,
    });
    return { ok: true, data };
  } catch (error) {
    return { ok: false, error: errorMessage(error) };
  }
}

export async function evaluateJobMatchAction(
  locale: Locale,
  payload: EvaluateJobMatchRequest,
): Promise<AiActionResult<JobMatchEvaluationResult>> {
  try {
    const { token } = await requireUser(['CANDIDATE'], locale);
    const data = await apiData<JobMatchEvaluationResult>('/ai/evaluate-job-match', {
      method: 'POST',
      body: payload,
      token,
      locale,
    });
    return { ok: true, data };
  } catch (error) {
    return { ok: false, error: errorMessage(error) };
  }
}

export async function evaluateJobMatchUploadAction(
  locale: Locale,
  formData: FormData,
): Promise<AiActionResult<JobMatchEvaluationResult>> {
  try {
    const { token } = await requireUser(['CANDIDATE'], locale);
    const data = await apiData<JobMatchEvaluationResult>('/ai/evaluate-job-match-upload', {
      method: 'POST',
      body: formData,
      token,
      locale,
    });
    return { ok: true, data };
  } catch (error) {
    return { ok: false, error: errorMessage(error) };
  }
}
