import { Role } from '@ltwnc/shared/client';

import {
  apiData,
  getMetaCatalog,
  normalizeLocale,
  requireBackofficeUser,
} from '@/components/backoffice/api-client';
import { JobForm } from '@/features/recruiter/jobs/job-form';

import type { RecruiterJob } from '@ltwnc/shared';

export default async function EditRecruiterJobPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale: rawLocale, id } = await params;
  const locale = normalizeLocale(rawLocale);
  const { token } = await requireBackofficeUser(locale, [Role.RECRUITER]);

  const [job, meta] = await Promise.all([
    apiData<RecruiterJob>(`/recruiter/jobs/${id}`, { locale, token }),
    getMetaCatalog(locale, ['skills', 'industries', 'locations', 'workModes']),
  ]);

  return (
    <JobForm
      locale={locale}
      job={job}
      skillsCatalog={meta.skills}
      locations={meta.locations}
      industries={meta.industries}
      workModes={meta.workModes}
    />
  );
}
