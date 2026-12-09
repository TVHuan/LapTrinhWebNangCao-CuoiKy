import 'server-only';
import { cache } from 'react';
import { getServerSession } from '@/lib/auth/session';
import type { AuthUser, UserRole } from '@ltwnc/shared';
import { apiData } from '@/lib/api/server';
import { redirect } from 'next/navigation';
import { ApiRequestError } from '@/lib/api/errors';
import type { Locale } from '@/lib/routes';

const getVerifiedUser = cache((token: string, locale: Locale) =>
  apiData<AuthUser>('/auth/me', { token, locale }),
);

function loginPath(locale: Locale, returnTo?: string) {
  return `/${locale}/login${returnTo ? `?returnTo=${encodeURIComponent(returnTo)}` : ''}`;
}

/**
 * Reads the user from the signed Auth.js session cookie: no network call. Use it in pages
 * and actions. The backend guard re-checks the live user on every API request, and Auth.js
 * marks the session expired when the refresh fails (locked user, changed password).
 */
/** Trang 403 dùng chung cho mọi ngôn ngữ; ?lang=en để hiện tiếng Anh. */
export function unauthorizedPath(locale: Locale) {
  return locale === 'en' ? '/unauthorized?lang=en' : '/unauthorized';
}

export async function requireUser(
  allowedRoles?: readonly UserRole[],
  locale: Locale = 'vi',
  returnTo?: string,
) {
  const session = await getServerSession();
  if (!session?.backend || session.error) redirect(loginPath(locale, returnTo));
  const user = session.backend.user;
  if (allowedRoles && !allowedRoles.includes(user.role)) redirect(unauthorizedPath(locale));
  return { user, token: session.backend.accessToken };
}

/**
 * Loads the live user from /auth/me. Only for layouts (they render on a full load, not on
 * every tab switch) and pages that show profile data that may have changed since sign-in.
 */
export async function requireVerifiedUser(
  allowedRoles?: readonly UserRole[],
  locale: Locale = 'vi',
  returnTo?: string,
) {
  const { token } = await requireUser(undefined, locale, returnTo);
  let user: AuthUser;
  try {
    user = await getVerifiedUser(token, locale);
  } catch (error) {
    if (error instanceof ApiRequestError && [401, 403].includes(error.statusCode))
      redirect(`/${locale}/login?expired=1`);
    throw error;
  }
  if (allowedRoles && !allowedRoles.includes(user.role)) redirect(unauthorizedPath(locale));
  return { user, token };
}
