import 'server-only';
import { auth } from '@/auth';
import type { AuthUser, UserRole } from '@ltwnc/shared';
import { apiData } from '@/lib/api/server';
import { redirect } from 'next/navigation';
import { ApiRequestError } from '@/lib/api/errors';
import type { Locale } from '@/lib/routes';
export async function requireUser(
  allowedRoles?: readonly UserRole[],
  locale: Locale = 'vi',
  returnTo?: string,
) {
  const session = await auth();
  if (!session?.backend || session.error)
    redirect(`/${locale}/login${returnTo ? `?returnTo=${encodeURIComponent(returnTo)}` : ''}`);
  let user: AuthUser;
  try {
    user = await apiData<AuthUser>('/auth/me', { token: session.backend.accessToken, locale });
  } catch (error) {
    if (error instanceof ApiRequestError && [401, 403].includes(error.statusCode))
      redirect(`/${locale}/login?expired=1`);
    throw error;
  }
  if (allowedRoles && !allowedRoles.includes(user.role)) redirect('/unauthorized');
  return { user, token: session.backend.accessToken };
}
