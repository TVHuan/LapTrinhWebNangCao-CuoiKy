'use server';

import { revalidatePath } from 'next/cache';
import {
  Role,
  type AiConnectionTestResult,
  type AiProvider,
  type AiProviderSettingItem,
  type UpdateAiProviderSettingInput,
} from '@ltwnc/shared';
import { apiData, requireBackofficeUser } from '@/components/backoffice/api-client';
import { errorMessage } from '@/lib/api/errors';
import type { Locale } from '@/lib/routes';

export type AdminAiActionResult<T> = { ok: true; data: T } | { ok: false; error: string };

export async function updateAiProviderAction(
  locale: Locale,
  provider: AiProvider,
  payload: UpdateAiProviderSettingInput,
): Promise<AdminAiActionResult<AiProviderSettingItem>> {
  try {
    const { token } = await requireBackofficeUser(locale, [Role.ADMIN]);
    const data = await apiData<AiProviderSettingItem>(`/admin/ai-settings/${provider}`, {
      method: 'PATCH',
      body: payload,
      token,
      locale,
    });
    revalidatePath(`/${locale}/admin/ai-settings`);
    return { ok: true, data };
  } catch (error) {
    return { ok: false, error: errorMessage(error) };
  }
}

export async function testAiProviderAction(
  locale: Locale,
  provider: AiProvider,
): Promise<AdminAiActionResult<AiConnectionTestResult>> {
  try {
    const { token } = await requireBackofficeUser(locale, [Role.ADMIN]);
    const data = await apiData<AiConnectionTestResult>(`/admin/ai-settings/${provider}/test`, {
      method: 'POST',
      token,
      locale,
    });
    return { ok: true, data };
  } catch (error) {
    return { ok: false, error: errorMessage(error) };
  }
}
