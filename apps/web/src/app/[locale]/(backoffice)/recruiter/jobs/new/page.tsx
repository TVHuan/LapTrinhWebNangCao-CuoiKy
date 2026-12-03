import { Role } from '@ltwnc/shared';

import {
  getMetaCatalog,
  normalizeLocale,
  requireBackofficeUser,
} from '@/components/backoffice/api-client';
import { JobForm } from '@/features/recruiter/jobs/job-form';


export default async function NewRecruiterJobPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale = normalizeLocale(rawLocale);
  await requireBackofficeUser(locale, [Role.RECRUITER]);
  const meta = await getMetaCatalog(locale);

  return <JobForm locale={locale} skillsCatalog={meta.skills} locations={meta.locations} />;
}
