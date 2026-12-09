'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import {
  CV_MAX_BYTES,
  CvDocumentMode,
  type CandidateProfile,
  type CreateCvDocumentInput,
  type CvDocument,
  type UpdateCvDocumentInput,
} from '@ltwnc/shared/client';
import { requireUser } from '@/lib/auth/require-user';
import { apiData, apiVoid } from '@/lib/api/server';
import { errorMessage } from '@/lib/api/errors';
import {
  contentToCanvasBlocks,
  createEmptyCvContent,
  getTemplateByKey,
  profileToCvContent,
} from './templates';
import type { Locale } from '@/lib/routes';

export type CvActionState = { ok?: boolean; message?: string; error?: string };

function revalidateCvHub(locale: Locale, includeCandidateOverview = false) {
  revalidatePath(`/${locale}/cv`);
  revalidatePath(`/${locale}/candidate/cvs`);
  if (includeCandidateOverview) {
    revalidatePath(`/${locale}/candidate`);
  }
}

export async function createCvFromTemplateAction(
  locale: Locale,
  templateKey: string,
  forceCanvas = false,
): Promise<CvActionState | void> {
  const { user, token } = await requireUser(['CANDIDATE'], locale);
  const template = getTemplateByKey(templateKey);
  const mode = forceCanvas ? CvDocumentMode.CANVAS : template.mode;

  // CV mới chỉ lấy dữ liệu thật của ứng viên; dữ liệu mẫu chỉ để xem trước trong thư viện mẫu.
  let content = createEmptyCvContent();
  try {
    const profile = await apiData<CandidateProfile>('/me/profile', { token, locale });
    content = profileToCvContent(profile, user, locale, content);
  } catch {
    content.personal.fullName = user.name;
    content.personal.email = user.email;
  }

  const payload: CreateCvDocumentInput = {
    title: locale === 'vi' ? `CV ${template.name.vi}` : `${template.name.en} CV`,
    mode,
    templateKey: template.key,
    locale,
    theme: template.defaultTheme,
    content,
    canvasBlocks:
      mode === CvDocumentMode.CANVAS
        ? contentToCanvasBlocks(content, template.defaultTheme, locale)
        : [],
  };

  let created: CvDocument;
  try {
    created = await apiData<CvDocument>('/me/cv-documents', {
      method: 'POST',
      token,
      locale,
      body: payload,
    });
  } catch (error) {
    return { ok: false, error: errorMessage(error) };
  }

  revalidateCvHub(locale);
  redirect(`/${locale}/cv/builder/${created.id}`);
}

export async function saveCvDocumentAction(
  locale: Locale,
  id: string,
  payload: UpdateCvDocumentInput,
): Promise<{ ok: true; document: CvDocument } | { ok: false; error: string }> {
  const { token } = await requireUser(['CANDIDATE'], locale);
  try {
    const updated = await apiData<CvDocument>(`/me/cv-documents/${id}`, {
      method: 'PATCH',
      token,
      locale,
      body: payload,
    });
    revalidateCvHub(locale);
    return { ok: true, document: updated };
  } catch (error) {
    return { ok: false, error: errorMessage(error) };
  }
}

export async function duplicateCvDocumentAction(
  locale: Locale,
  id: string,
): Promise<CvActionState> {
  const { token } = await requireUser(['CANDIDATE'], locale);
  try {
    await apiData<CvDocument>(`/me/cv-documents/${id}/duplicate`, {
      method: 'POST',
      token,
      locale,
    });
    revalidateCvHub(locale);
    return {
      ok: true,
      message: locale === 'vi' ? 'Đã nhân bản CV.' : 'CV duplicated.',
    };
  } catch (error) {
    return { ok: false, error: errorMessage(error) };
  }
}

export async function deleteCvDocumentAction(locale: Locale, id: string): Promise<CvActionState> {
  const { token } = await requireUser(['CANDIDATE'], locale);
  try {
    await apiVoid(`/me/cv-documents/${id}`, {
      method: 'DELETE',
      token,
      locale,
    });
    revalidateCvHub(locale);
    return {
      ok: true,
      message: locale === 'vi' ? 'Đã xóa bản thiết kế CV.' : 'CV deleted.',
    };
  } catch (error) {
    return { ok: false, error: errorMessage(error) };
  }
}

export async function publishCvPdfAction(
  locale: Locale,
  id: string,
  formData: FormData,
): Promise<{ ok: true; document: CvDocument } | { ok: false; error: string }> {
  const { token } = await requireUser(['CANDIDATE'], locale);
  const file = formData.get('file');
  if (!(file instanceof File) || file.size === 0) {
    return {
      ok: false,
      error: locale === 'vi' ? 'Không tạo được tệp PDF.' : 'Could not create PDF file.',
    };
  }
  if (file.size > CV_MAX_BYTES) {
    return {
      ok: false,
      error: locale === 'vi' ? 'Tệp PDF vượt quá 5 MB.' : 'PDF exceeds 5 MB limit.',
    };
  }

  const upload = new FormData();
  upload.set('file', file, file.name);
  try {
    const document = await apiData<CvDocument>(`/me/cv-documents/${id}/publish-pdf`, {
      method: 'POST',
      token,
      locale,
      body: upload,
    });
    revalidateCvHub(locale, true);
    return { ok: true, document };
  } catch (error) {
    return { ok: false, error: errorMessage(error) };
  }
}

export async function fetchProfileForCvSyncAction(locale: Locale): Promise<
  | {
      ok: true;
      profile: CandidateProfile;
      user: { name: string; email: string; avatarUrl?: string | null };
    }
  | { ok: false; error: string }
> {
  const { user, token } = await requireUser(['CANDIDATE'], locale);
  try {
    const profile = await apiData<CandidateProfile>('/me/profile', { token, locale });
    return {
      ok: true,
      profile,
      user: { name: user.name, email: user.email, avatarUrl: user.avatarUrl },
    };
  } catch (error) {
    return { ok: false, error: errorMessage(error) };
  }
}
