import { cookies } from 'next/headers';

const AUTH_COOKIE_PREFIXES = [
  'authjs.',
  '__Secure-authjs.',
  '__Host-authjs.',
  'next-auth.',
  '__Secure-next-auth.',
  '__Host-next-auth.',
] as const;

export const CANONICAL_AUTH_COOKIE_NAMES = [
  'authjs.session-token',
  '__Secure-authjs.session-token',
  'authjs.callback-url',
  '__Secure-authjs.callback-url',
  'authjs.csrf-token',
  '__Host-authjs.csrf-token',
  'authjs.pkce.code_verifier',
  '__Secure-authjs.pkce.code_verifier',
] as const;

export function isAuthCookieName(name: string): boolean {
  return AUTH_COOKIE_PREFIXES.some((prefix) => name.startsWith(prefix));
}

export function collectAuthCookieNames(existingNames: Iterable<string>): string[] {
  const names = new Set<string>(CANONICAL_AUTH_COOKIE_NAMES);
  for (const name of existingNames) {
    if (isAuthCookieName(name)) {
      names.add(name);
    }
  }
  return Array.from(names);
}

export function expiredAuthCookieOptions(name: string) {
  const isSecurePrefixed = name.startsWith('__Secure-') || name.startsWith('__Host-');
  return {
    path: '/',
    maxAge: 0,
    expires: new Date(0),
    httpOnly: true,
    sameSite: 'lax' as const,
    ...(isSecurePrefixed ? { secure: true } : {}),
  };
}

/**
 * Explicitly expire every Auth.js / NextAuth cookie (including HTTPS `__Secure-` / `__Host-`
 * and chunked `.0`/`.1` session cookies) in the current Next.js request context.
 */
export async function clearAuthCookies(): Promise<void> {
  try {
    const store = await cookies();
    const names = collectAuthCookieNames(store.getAll().map((c) => c.name));
    for (const name of names) {
      store.set(name, '', expiredAuthCookieOptions(name));
    }
  } catch {
    // Ignore when invoked outside a Next.js request context (e.g. unit tests).
  }
}
