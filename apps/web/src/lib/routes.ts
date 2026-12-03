import type { UserRole } from '@ltwnc/shared';

export type Locale = 'vi' | 'en';
export const isLocale = (value: string): value is Locale => value === 'vi' || value === 'en';
export const href = (locale: Locale, path = '') => `/${locale}${path}`;
export function safeReturnTo(value: unknown, fallback = '/vi/candidate'): string {
  const pathname = typeof value === 'string' ? value.split(/[?#]/, 1)[0] : '';
  if (
    typeof value !== 'string' ||
    !/^\/(vi|en)(\/|$)/.test(value) ||
    /[\\\x00-\x20]/.test(value) ||
    /%(?:2f|5c|0[0-9a-f]|1[0-9a-f])/i.test(pathname)
  )
    return fallback;
  const url = new URL(value, 'https://internpath.local');
  if (url.origin !== 'https://internpath.local' || !/^\/(vi|en)(\/|$)/.test(url.pathname))
    return fallback;
  return `${url.pathname}${url.search}${url.hash}`;
}
export function roleHome(role: UserRole, locale: Locale) {
  return href(
    locale,
    role === 'CANDIDATE' ? '/candidate' : role === 'RECRUITER' ? '/recruiter' : '/admin',
  );
}
