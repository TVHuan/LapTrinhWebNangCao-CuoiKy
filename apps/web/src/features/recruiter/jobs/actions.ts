'use server';

import { revalidatePath } from 'next/cache';

import { createJobSchema, reopenJobSchema, updateJobSchema } from '@ltwnc/shared';
import { Role } from '@ltwnc/shared/client';

import {
  apiData,
  apiVoid,
  assertBackofficeRole,
  toActionError,
} from '@/components/backoffice/api-client';

import type { ActionResult } from '@/components/backoffice/api-client';
import type {
  CreateJobInput,
  Locale,
  RecruiterJob,
  ReopenJobInput,
  UpdateJobInput,
} from '@ltwnc/shared';

export async function createRecruiterJobAction(
  locale: Locale,
  input: CreateJobInput,
): Promise<ActionResult<RecruiterJob>> {
  try {
    const { token } = await assertBackofficeRole(locale, [Role.RECRUITER]);
    const parsed = createJobSchema.parse(input);
    const data = await apiData<RecruiterJob>('/recruiter/jobs', {
      method: 'POST',
      body: parsed,
      locale,
      token,
    });
    revalidatePath(`/${locale}/recruiter/jobs`);
    revalidatePath(`/${locale}/recruiter`);
    return { ok: true, data };
  } catch (err) {
    return toActionError(err);
  }
}

export async function updateRecruiterJobAction(
  locale: Locale,
  jobId: string,
  input: UpdateJobInput,
): Promise<ActionResult<RecruiterJob>> {
  try {
    const { token } = await assertBackofficeRole(locale, [Role.RECRUITER]);
    const parsed = updateJobSchema.parse(input);
    const data = await apiData<RecruiterJob>(`/recruiter/jobs/${jobId}`, {
      method: 'PATCH',
      body: parsed,
      locale,
      token,
    });
    revalidatePath(`/${locale}/recruiter/jobs`);
    revalidatePath(`/${locale}/recruiter/jobs/${jobId}/edit`);
    return { ok: true, data };
  } catch (err) {
    return toActionError(err);
  }
}

export async function deleteRecruiterJobAction(
  locale: Locale,
  jobId: string,
): Promise<ActionResult<void>> {
  try {
    const { token } = await assertBackofficeRole(locale, [Role.RECRUITER]);
    await apiVoid(`/recruiter/jobs/${jobId}`, {
      method: 'DELETE',
      locale,
      token,
    });
    revalidatePath(`/${locale}/recruiter/jobs`);
    revalidatePath(`/${locale}/recruiter`);
    return { ok: true };
  } catch (err) {
    return toActionError(err);
  }
}

export async function publishRecruiterJobAction(
  locale: Locale,
  jobId: string,
): Promise<ActionResult<RecruiterJob>> {
  try {
    const { token } = await assertBackofficeRole(locale, [Role.RECRUITER]);
    const data = await apiData<RecruiterJob>(`/recruiter/jobs/${jobId}/publish`, {
      method: 'POST',
      locale,
      token,
    });
    revalidatePath(`/${locale}/recruiter/jobs`);
    revalidatePath(`/${locale}/recruiter/jobs/${jobId}/edit`);
    revalidatePath(`/${locale}/recruiter`);
    return { ok: true, data };
  } catch (err) {
    return toActionError(err);
  }
}

export async function closeRecruiterJobAction(
  locale: Locale,
  jobId: string,
): Promise<ActionResult<RecruiterJob>> {
  try {
    const { token } = await assertBackofficeRole(locale, [Role.RECRUITER]);
    const data = await apiData<RecruiterJob>(`/recruiter/jobs/${jobId}/close`, {
      method: 'POST',
      locale,
      token,
    });
    revalidatePath(`/${locale}/recruiter/jobs`);
    revalidatePath(`/${locale}/recruiter/jobs/${jobId}/edit`);
    return { ok: true, data };
  } catch (err) {
    return toActionError(err);
  }
}

export async function reopenRecruiterJobAction(
  locale: Locale,
  jobId: string,
  input: ReopenJobInput,
): Promise<ActionResult<RecruiterJob>> {
  try {
    const { token } = await assertBackofficeRole(locale, [Role.RECRUITER]);
    const parsed = reopenJobSchema.parse(input);
    const data = await apiData<RecruiterJob>(`/recruiter/jobs/${jobId}/reopen`, {
      method: 'POST',
      body: parsed,
      locale,
      token,
    });
    revalidatePath(`/${locale}/recruiter/jobs`);
    revalidatePath(`/${locale}/recruiter/jobs/${jobId}/edit`);
    return { ok: true, data };
  } catch (err) {
    return toActionError(err);
  }
}
