import Link from 'next/link';

import { CompanyStatus, Role } from '@ltwnc/shared/client';

import {
  apiData,
  getBackofficeMessages,
  getMetaCatalog,
  normalizeLocale,
  requireBackofficeUser,
} from '@/components/backoffice/api-client';
import { EmptyState } from '@/components/ui/empty-state';
import { JobForm } from '@/features/recruiter/jobs/job-form';

import type { RecruiterCompany } from '@ltwnc/shared';

export default async function NewRecruiterJobPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale = normalizeLocale(rawLocale);
  const { token } = await requireBackofficeUser(locale, [Role.RECRUITER]);
  const company = await apiData<RecruiterCompany>('/recruiter/company', { locale, token });

  // T03: an unapproved company cannot create drafts on the server; send the recruiter to
  // the company profile instead of showing a form that the backend would reject.
  if (company.status !== CompanyStatus.APPROVED) {
    const msg = getBackofficeMessages(locale).recruiter;
    return (
      <EmptyState
        title={msg.jobs.companyNotApprovedTitle}
        description={msg.jobs.companyNotApprovedDesc}
        action={
          <Link
            href={`/${locale}/recruiter/company`}
            className="inline-flex rounded-lg bg-[#087f6b] px-4 py-2 text-sm font-semibold text-white hover:bg-[#066b5a]"
          >
            {msg.jobs.goToCompany}
          </Link>
        }
      />
    );
  }

  const meta = await getMetaCatalog(locale, ['skills', 'industries', 'locations', 'workModes']);
  return (
    <JobForm
      locale={locale}
      skillsCatalog={meta.skills}
      locations={meta.locations}
      industries={meta.industries}
      workModes={meta.workModes}
    />
  );
}
