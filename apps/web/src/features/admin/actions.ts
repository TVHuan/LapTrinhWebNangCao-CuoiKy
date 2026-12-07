'use server';

import { revalidatePath } from 'next/cache';

import { hideJobSchema, rejectCompanySchema } from '@ltwnc/shared';
import { Role } from '@ltwnc/shared/client';

import { apiData, assertBackofficeRole, toActionError } from '@/components/backoffice/api-client';

import type { ActionResult } from '@/components/backoffice/api-client';
import type { AdminCompany, AdminJob, AdminUser, Locale } from '@ltwnc/shared';

export async function approveAdminCompanyAction(
  locale: Locale,
  companyId: string,
): Promise<ActionResult<AdminCompany>> {
  try {
    const { token } = await assertBackofficeRole(locale, [Role.ADMIN]);
    const data = await apiData<AdminCompany>(`/admin/companies/${companyId}/approve`, {
      method: 'PATCH',
      locale,
      token,
    });
    revalidatePath(`/${locale}/admin/companies`);
    revalidatePath(`/${locale}/admin`);
    return { ok: true, data };
  } catch (err) {
    return toActionError(err);
  }
}

export async function rejectAdminCompanyAction(
  locale: Locale,
  companyId: string,
  reason: string,
): Promise<ActionResult<AdminCompany>> {
  try {
    const { token } = await assertBackofficeRole(locale, [Role.ADMIN]);
    const parsed = rejectCompanySchema.parse({ reason });
    const data = await apiData<AdminCompany>(`/admin/companies/${companyId}/reject`, {
      method: 'PATCH',
      body: parsed,
      locale,
      token,
    });
    revalidatePath(`/${locale}/admin/companies`);
    revalidatePath(`/${locale}/admin`);
    return { ok: true, data };
  } catch (err) {
    return toActionError(err);
  }
}

export async function hideAdminJobAction(
  locale: Locale,
  jobId: string,
  reason: string,
): Promise<ActionResult<AdminJob>> {
  try {
    const { token } = await assertBackofficeRole(locale, [Role.ADMIN]);
    const parsed = hideJobSchema.parse({ reason });
    const data = await apiData<AdminJob>(`/admin/jobs/${jobId}/hide`, {
      method: 'PATCH',
      body: parsed,
      locale,
      token,
    });
    revalidatePath(`/${locale}/admin/jobs`);
    revalidatePath(`/${locale}/admin`);
    return { ok: true, data };
  } catch (err) {
    return toActionError(err);
  }
}

export async function unhideAdminJobAction(
  locale: Locale,
  jobId: string,
): Promise<ActionResult<AdminJob>> {
  try {
    const { token } = await assertBackofficeRole(locale, [Role.ADMIN]);
    const data = await apiData<AdminJob>(`/admin/jobs/${jobId}/unhide`, {
      method: 'PATCH',
      locale,
      token,
    });
    revalidatePath(`/${locale}/admin/jobs`);
    revalidatePath(`/${locale}/admin`);
    return { ok: true, data };
  } catch (err) {
    return toActionError(err);
  }
}

export async function lockAdminUserAction(
  locale: Locale,
  userId: string,
): Promise<ActionResult<AdminUser>> {
  try {
    const { user, token } = await assertBackofficeRole(locale, [Role.ADMIN]);
    if (user.id === userId) {
      return {
        ok: false,
        error: {
          statusCode: 400,
          code: 'CANNOT_LOCK_SELF',
          message: 'Cannot lock your own account',
          details: null,
        },
      };
    }
    const data = await apiData<AdminUser>(`/admin/users/${userId}/lock`, {
      method: 'PATCH',
      locale,
      token,
    });
    revalidatePath(`/${locale}/admin/users`);
    return { ok: true, data };
  } catch (err) {
    return toActionError(err);
  }
}

export async function unlockAdminUserAction(
  locale: Locale,
  userId: string,
): Promise<ActionResult<AdminUser>> {
  try {
    const { token } = await assertBackofficeRole(locale, [Role.ADMIN]);
    const data = await apiData<AdminUser>(`/admin/users/${userId}/unlock`, {
      method: 'PATCH',
      locale,
      token,
    });
    revalidatePath(`/${locale}/admin/users`);
    return { ok: true, data };
  } catch (err) {
    return toActionError(err);
  }
}
