import type { Locale } from '@/lib/routes';
import { Role, type AdminCatalogItem, type CatalogKind } from '@ltwnc/shared';
import {
  apiData,
  normalizeLocale,
  requireBackofficeUser,
} from '@/components/backoffice/api-client';
import { AdminCatalogsClient } from '@/features/admin/components/admin-catalogs-client';

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  return {
    title: locale === 'en' ? 'Catalogs' : 'Danh mục',
    robots: { index: false, follow: false },
  };
}

export default async function CatalogsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: rawLocale } = await params;
  const locale = normalizeLocale(rawLocale);
  const { token } = await requireBackofficeUser(locale, [Role.ADMIN]);
  const kinds: CatalogKind[] = ['industries', 'positions', 'skills', 'locations', 'work-modes'];
  const rows = await Promise.all(
    kinds.map((kind) => apiData<AdminCatalogItem[]>(`/admin/catalogs/${kind}`, { locale, token })),
  );
  return (
    <AdminCatalogsClient
      locale={locale}
      initialData={
        Object.fromEntries(kinds.map((kind, i) => [kind, rows[i]])) as Record<
          CatalogKind,
          AdminCatalogItem[]
        >
      }
    />
  );
}
