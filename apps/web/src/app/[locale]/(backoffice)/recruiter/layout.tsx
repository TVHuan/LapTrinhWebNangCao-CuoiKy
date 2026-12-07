import { Role } from '@ltwnc/shared/client';

import { normalizeLocale, requireBackofficeUser } from '@/components/backoffice/api-client';

import type { ReactNode } from 'react';

export default async function RecruiterLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale = normalizeLocale(rawLocale);
  await requireBackofficeUser(locale, [Role.RECRUITER]);
  return <>{children}</>;
}
