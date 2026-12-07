'use server';

import { revalidatePath } from 'next/cache';

import { companyInfoSchema } from '@ltwnc/shared';
import { Role } from '@ltwnc/shared/client';

import { apiData, assertBackofficeRole, toActionError } from '@/components/backoffice/api-client';

import type { ActionResult } from '@/components/backoffice/api-client';
import type { CompanyInfoInput, CompanyLogo, Locale, RecruiterCompany } from '@ltwnc/shared';

export async function updateRecruiterCompanyAction(
  locale: Locale,
  input: CompanyInfoInput,
): Promise<ActionResult<RecruiterCompany>> {
  try {
    const { token } = await assertBackofficeRole(locale, [Role.RECRUITER]);
    const parsed = companyInfoSchema.parse(input);
    const data = await apiData<RecruiterCompany>('/recruiter/company', {
      method: 'PUT',
      body: parsed,
      locale,
      token,
    });
    revalidatePath(`/${locale}/recruiter/company`);
    revalidatePath(`/${locale}/recruiter`);
    return { ok: true, data };
  } catch (err) {
    return toActionError(err);
  }
}

export async function uploadCompanyLogoAction(
  locale: Locale,
  formData: FormData,
): Promise<ActionResult<CompanyLogo>> {
  try {
    const { token } = await assertBackofficeRole(locale, [Role.RECRUITER]);
    const data = await apiData<CompanyLogo>('/recruiter/company/logo', {
      method: 'POST',
      formData,
      locale,
      token,
    });
    revalidatePath(`/${locale}/recruiter/company`);
    return { ok: true, data };
  } catch (err) {
    return toActionError(err);
  }
}
