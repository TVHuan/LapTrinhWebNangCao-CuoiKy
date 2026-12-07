import { Role } from '@ltwnc/shared/client';

import { normalizeLocale } from '@/components/backoffice/api-client';
import { requireVerifiedUser } from '@/lib/auth/require-user';
import { BackofficeShell } from '@/components/layouts/backoffice/backoffice-shell';

import type { ReactNode } from 'react';

export default async function BackofficeLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale = normalizeLocale(rawLocale);
  const { user } = await requireVerifiedUser([Role.RECRUITER, Role.ADMIN], locale);

  return (
    <BackofficeShell locale={locale} user={user}>
      {children}
    </BackofficeShell>
  );
}
