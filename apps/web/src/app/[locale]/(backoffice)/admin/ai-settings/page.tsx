import type { Locale } from '@/lib/routes';
import { Role, type AiProviderSettingItem } from '@ltwnc/shared';
import {
  apiData,
  normalizeLocale,
  requireBackofficeUser,
} from '@/components/backoffice/api-client';
import { AdminAiSettingsClient } from '@/features/ai/components/admin-ai-settings-client';

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  return {
    title: locale === 'en' ? 'AI settings' : 'Cấu hình AI',
    robots: { index: false, follow: false },
  };
}

export default async function AdminAiSettingsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale = normalizeLocale(rawLocale);
  const { token } = await requireBackofficeUser(locale, [Role.ADMIN]);
  const settings = await apiData<AiProviderSettingItem[]>('/admin/ai-settings', {
    locale,
    token,
  });

  return <AdminAiSettingsClient locale={locale} initialSettings={settings} />;
}
