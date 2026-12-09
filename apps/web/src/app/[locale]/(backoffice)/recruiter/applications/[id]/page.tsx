import type { Locale } from '@/lib/routes';
import { Role } from '@ltwnc/shared/client';

import {
  apiData,
  normalizeLocale,
  requireBackofficeUser,
} from '@/components/backoffice/api-client';
import { ApplicationDetailClient } from '@/features/recruiter/applications/application-detail-client';

import type { RecruiterApplication } from '@ltwnc/shared';

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  return {
    title: locale === 'en' ? 'Application details' : 'Chi tiết đơn ứng tuyển',
    robots: { index: false, follow: false },
  };
}

export default async function RecruiterApplicationDetailPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale: rawLocale, id } = await params;
  const locale = normalizeLocale(rawLocale);
  const { token } = await requireBackofficeUser(locale, [Role.RECRUITER]);

  const application = await apiData<RecruiterApplication>(`/recruiter/applications/${id}`, {
    locale,
    token,
  });

  return <ApplicationDetailClient locale={locale} application={application} />;
}
