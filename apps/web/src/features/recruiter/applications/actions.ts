'use server';

import { revalidatePath } from 'next/cache';

import {
  Role,
  changeApplicationStatusSchema,
  createApplicationNoteSchema,
} from '@ltwnc/shared';

import {
  apiData,
  assertBackofficeRole,
  toActionError,
} from '@/components/backoffice/api-client';

import type { ActionResult } from '@/components/backoffice/api-client';
import type {
  ApplicationNote,
  ChangeApplicationStatusInput,
  CreateApplicationNoteInput,
  Locale,
  RecruiterApplication,
} from '@ltwnc/shared';

export async function changeApplicationStatusAction(
  locale: Locale,
  applicationId: string,
  input: ChangeApplicationStatusInput,
): Promise<ActionResult<RecruiterApplication>> {
  try {
    const { token } = await assertBackofficeRole(locale, [Role.RECRUITER]);
    const parsed = changeApplicationStatusSchema.parse(input);
    const data = await apiData<RecruiterApplication>(
      `/recruiter/applications/${applicationId}/status`,
      {
        method: 'PATCH',
        body: parsed,
        locale,
        token,
      },
    );
    revalidatePath(`/${locale}/recruiter/applications/${applicationId}`);
    revalidatePath(`/${locale}/recruiter`);
    return { ok: true, data };
  } catch (err) {
    return toActionError(err);
  }
}

export async function createApplicationNoteAction(
  locale: Locale,
  applicationId: string,
  input: CreateApplicationNoteInput,
): Promise<ActionResult<ApplicationNote>> {
  try {
    const { token } = await assertBackofficeRole(locale, [Role.RECRUITER]);
    const parsed = createApplicationNoteSchema.parse(input);
    const data = await apiData<ApplicationNote>(
      `/recruiter/applications/${applicationId}/notes`,
      {
        method: 'POST',
        body: parsed,
        locale,
        token,
      },
    );
    revalidatePath(`/${locale}/recruiter/applications/${applicationId}`);
    return { ok: true, data };
  } catch (err) {
    return toActionError(err);
  }
}

/** Fetches a fresh short-lived signed URL for the CV without caching it. */
export async function getFreshCvDownloadUrlAction(
  locale: Locale,
  cvId: string,
): Promise<ActionResult<{ url: string }>> {
  try {
    const { token } = await assertBackofficeRole(locale, [Role.RECRUITER]);
    const data = await apiData<{ url: string }>(`/files/cvs/${cvId}`, {
      locale,
      token,
    });
    return { ok: true, data };
  } catch (err) {
    return toActionError(err);
  }
}
