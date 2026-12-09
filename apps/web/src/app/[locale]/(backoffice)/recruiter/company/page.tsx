import type { Locale } from '@/lib/routes';
import { Role } from '@ltwnc/shared/client';

import {
  apiData,
  getMetaCatalog,
  normalizeLocale,
  requireBackofficeUser,
} from '@/components/backoffice/api-client';
import { CompanyForm } from '@/features/recruiter/company/company-form';

import type { RecruiterCompany } from '@ltwnc/shared';

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  return {
    title: locale === 'en' ? 'Company profile' : 'Hồ sơ công ty',
    robots: { index: false, follow: false },
  };
}

export default async function RecruiterCompanyPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale = normalizeLocale(rawLocale);
  const { token } = await requireBackofficeUser(locale, [Role.RECRUITER]);

  const [company, meta] = await Promise.all([
    apiData<RecruiterCompany>('/recruiter/company', { locale, token }),
    getMetaCatalog(locale, ['industries', 'locations']),
  ]);

  return (
    <CompanyForm
      locale={locale}
      company={company}
      industries={meta.industries}
      locations={meta.locations}
    />
  );
}
