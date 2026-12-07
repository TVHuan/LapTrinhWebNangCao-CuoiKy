import 'server-only';
import { cache } from 'react';
import { getServerSession } from '@/lib/auth/session';
import type { AuthUser, UserRole } from '@ltwnc/shared';
import { apiData } from '@/lib/api/server';
import { redirect } from 'next/navigation';
import { ApiRequestError } from '@/lib/api/errors';
import type { Locale } from '@/lib/routes';
export const getVerifiedUser = cache((token: string, locale: Locale) =>
  apiData<AuthUser>('/auth/me', { token, locale }),
);

/** Mutations go straight to the protected backend endpoint, whose guard checks
 * the live user/role. Do not add a separate /auth/me roundtrip before each write. */
export async function requireSessionUser(
  allowedRoles?: readonly UserRole[],
  locale: Locale = 'vi',
) {
  const session = await getServerSession();
  if (!session?.backend || session.error) redirect(`/${locale}/login`);
  const user = session.backend.user;
  if (allowedRoles && !allowedRoles.includes(user.role)) redirect('/unauthorized');
  return { user, token: session.backend.accessToken };
}
export async function requireUser(
  allowedRoles?: readonly UserRole[],
  locale: Locale = 'vi',
  returnTo?: string,
) {
  const session = await getServerSession();
  if (!session?.backend || session.error)
    redirect(`/${locale}/login${returnTo ? `?returnTo=${encodeURIComponent(returnTo)}` : ''}`);
  let user: AuthUser;
  try {
    user = await getVerifiedUser(session.backend.accessToken, locale);
  } catch (error) {
    if (error instanceof ApiRequestError && [401, 403].includes(error.statusCode))
      redirect(`/${locale}/login?expired=1`);
    throw error;
  }
  if (allowedRoles && !allowedRoles.includes(user.role)) redirect('/unauthorized');
  return { user, token: session.backend.accessToken };
}
