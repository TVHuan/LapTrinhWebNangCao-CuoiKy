'use server';

import { updateTag } from 'next/cache';
import {
  catalogInputSchema,
  catalogKindSchema,
  Role,
  type AdminCatalogItem,
  type CatalogInput,
  type CatalogKind,
  type Locale,
} from '@ltwnc/shared';
import {
  apiData,
  apiVoid,
  assertBackofficeRole,
  toActionError,
  type ActionResult,
} from '@/components/backoffice/api-client';

export async function saveCatalogAction(
  locale: Locale,
  kind: CatalogKind,
  input: CatalogInput,
  id?: string,
): Promise<ActionResult<AdminCatalogItem>> {
  try {
    const { token } = await assertBackofficeRole(locale, [Role.ADMIN]);
    const category = catalogKindSchema.parse(kind);
    if (id && !/^[0-9a-f-]{36}$/i.test(id)) throw new Error('Invalid ID');
    const data = await apiData<AdminCatalogItem>(
      `/admin/catalogs/${category}${id ? `/${id}` : ''}`,
      { locale, token, method: id ? 'PATCH' : 'POST', body: catalogInputSchema.parse(input) },
    );
    updateTag('catalogs');
    return { ok: true, data };
  } catch (error) {
    return toActionError(error);
  }
}

export async function deleteCatalogAction(
  locale: Locale,
  kind: CatalogKind,
  id: string,
): Promise<ActionResult> {
  try {
    const { token } = await assertBackofficeRole(locale, [Role.ADMIN]);
    const category = catalogKindSchema.parse(kind);
    if (!/^[0-9a-f-]{36}$/i.test(id)) throw new Error('Invalid ID');
    await apiVoid(`/admin/catalogs/${category}/${id}`, { locale, token, method: 'DELETE' });
    updateTag('catalogs');
    return { ok: true };
  } catch (error) {
    return toActionError(error);
  }
}
