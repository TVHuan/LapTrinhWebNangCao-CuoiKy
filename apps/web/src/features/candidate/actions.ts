'use server';
import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import {
  applySchema,
  type CandidateApplication,
  type CvDownload,
  type CvFile,
  type CandidateProfile,
  basicProfileSchema,
  educationStepSchema,
  skillsStepSchema,
  projectsStepSchema,
} from '@ltwnc/shared';
import { requireUser } from '@/lib/auth/require-user';
import { apiData, apiVoid } from '@/lib/api/server';
import { ApiRequestError, errorMessage } from '@/lib/api/errors';
import { validateCv } from './validation';
import type { Locale } from '@/lib/routes';
export type MutationState = {
  error?: string;
  success?: string;
  url?: string;
  fields?: Record<string, string>;
  applicationId?: string;
  profileIncomplete?: boolean;
  missingStep?: string;
};
export type CandidateOperation =
  | 'save'
  | 'unsave'
  | 'apply'
  | 'withdraw'
  | 'cv-upload'
  | 'cv-delete'
  | 'cv-default'
  | 'cv-download';
export async function candidateAction(
  locale: Locale,
  operation: CandidateOperation,
  id: string,
  _state: MutationState,
  form: FormData,
): Promise<MutationState> {
  const { token } = await requireUser(['CANDIDATE'], locale);
  if (operation !== 'cv-upload' && !z.uuid().safeParse(id).success) return { error: 'Invalid ID' };
  try {
    if (operation === 'save')
      await apiVoid(`/me/saved-jobs/${id}`, { method: 'PUT', token, locale });
    if (operation === 'unsave')
      await apiVoid(`/me/saved-jobs/${id}`, { method: 'DELETE', token, locale });
    if (operation === 'withdraw')
      await apiData(`/me/applications/${id}/withdraw`, { method: 'POST', token, locale });
    if (operation === 'cv-delete')
      await apiVoid(`/me/cvs/${id}`, { method: 'DELETE', token, locale });
    if (operation === 'cv-default')
      await apiData(`/me/cvs/${id}/default`, { method: 'PATCH', token, locale });
    if (operation === 'cv-download') {
      const data = await apiData<CvDownload>(`/files/cvs/${id}`, { token, locale });
      return { url: data.url };
    }
    if (operation === 'cv-upload') {
      const file = form.get('file');
      if (!(file instanceof File))
        return { error: locale === 'vi' ? 'Vui lòng chọn CV.' : 'Please choose a CV.' };
      const error = validateCv(file, locale);
      if (error) return { error };
      const data = new FormData();
      data.set('file', file);
      await apiData('/me/cvs', { method: 'POST', body: data, token, locale });
    }
    if (operation === 'apply') {
      const uploadFile = form.get('file');
      let cvFileId = String(form.get('cvFileId') ?? '');
      if (uploadFile instanceof File && uploadFile.size > 0) {
        const fileError = validateCv(uploadFile, locale);
        if (fileError) return { error: fileError };
        const uploadData = new FormData();
        uploadData.set('file', uploadFile);
        const uploaded = await apiData<CvFile>('/me/cvs', {
          method: 'POST',
          body: uploadData,
          token,
          locale,
        });
        cvFileId = uploaded.id;
        revalidatePath(`/${locale}/cv`);
      }
      const result = applySchema.safeParse({
        cvFileId,
        coverLetter: form.get('coverLetter'),
      });
      if (!result.success)
        return {
          error:
            locale === 'vi'
              ? 'Vui lòng chọn hoặc tải lên CV PDF hợp lệ và kiểm tra thư giới thiệu (tối đa 3.000 ký tự).'
              : 'Choose a CV or upload a valid PDF and check your cover letter (up to 3,000 characters).',
        };
      const application = await apiData<CandidateApplication>(`/jobs/${id}/applications`, {
        method: 'POST',
        body: result.data,
        token,
        locale,
      });
      revalidatePath(`/${locale}/candidate`, 'layout');
      return {
        applicationId: application.id,
        success: locale === 'vi' ? 'Đã gửi đơn ứng tuyển.' : 'Application submitted.',
      };
    }
    if (operation.startsWith('cv-')) {
      revalidatePath(`/${locale}/cv`);
      revalidatePath(`/${locale}/candidate/cvs`);
    } else if (operation === 'withdraw') {
      revalidatePath(`/${locale}/candidate/applications`);
      revalidatePath(`/${locale}/candidate/applications/${id}`);
    } else revalidatePath(`/${locale}/candidate/saved-jobs`);
    return { success: locale === 'vi' ? 'Đã cập nhật thành công.' : 'Updated successfully.' };
  } catch (error) {
    return {
      error: errorMessage(error),
      ...(error instanceof ApiRequestError && {
        fields: Object.fromEntries((error.details ?? []).map((x) => [x.field, x.message])),
        profileIncomplete: error.code === 'PROFILE_INCOMPLETE',
        missingStep:
          error.code === 'PROFILE_INCOMPLETE'
            ? error.details
                ?.find((x) => ['BASIC', 'EDUCATION', 'SKILLS'].includes(x.field))
                ?.field.toLowerCase()
            : undefined,
      }),
    };
  }
}
export type ProfileState = MutationState & { profile?: CandidateProfile };
export async function saveProfile(
  locale: Locale,
  step: string,
  payload: unknown,
): Promise<ProfileState> {
  const { token } = await requireUser(['CANDIDATE'], locale);
  const schemas = {
    basic: basicProfileSchema,
    education: educationStepSchema,
    skills: skillsStepSchema,
    projects: projectsStepSchema,
  };
  if (!(step in schemas)) return { error: 'Invalid step' };
  const result = schemas[step as keyof typeof schemas].safeParse(payload);
  if (!result.success)
    return {
      fields: Object.fromEntries(
        result.error.issues.map((i) => [
          i.path.join('.'),
          locale === 'vi' ? 'Vui lòng kiểm tra giá trị này.' : 'Please check this value.',
        ]),
      ),
      error:
        locale === 'vi'
          ? 'Kiểm tra các trường được đánh dấu.'
          : 'Please review the highlighted fields.',
    };
  try {
    const profile = await apiData<CandidateProfile>(`/me/profile/${step}`, {
      method: 'PUT',
      body: result.data,
      token,
      locale,
    });
    // The editor commits the returned profile locally; do not rerender its layout.
    revalidatePath(`/${locale}/candidate`);
    revalidatePath(`/${locale}/candidate/recommended-jobs`);
    return {
      profile,
      success: locale === 'vi' ? 'Đã lưu lên tài khoản.' : 'Saved to your account.',
    };
  } catch (error) {
    return {
      error: errorMessage(error),
      fields:
        error instanceof ApiRequestError
          ? Object.fromEntries((error.details ?? []).map((x) => [x.field, x.message]))
          : undefined,
    };
  }
}
