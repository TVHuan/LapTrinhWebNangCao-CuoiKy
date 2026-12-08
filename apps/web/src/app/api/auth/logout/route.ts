import { NextRequest, NextResponse } from 'next/server';

import { auth } from '@/auth';
import { apiVoid } from '@/lib/api/server';
import { collectAuthCookieNames, expiredAuthCookieOptions } from '@/lib/auth/clear-cookies';

export const dynamic = 'force-dynamic';

/**
 * Dedicated logout Route Handler outside `proxy.ts` matcher.
 *
 * Calling `signOut({ redirectTo })` inside a Server Action on a locale route passes through
 * `proxy.ts` (`auth(...)`) and throws `NEXT_REDIRECT`, which on Netlify can drop or fail to
 * clear `__Secure-authjs.session-token` (or chunked `.0`/`.1` cookies).
 *
 * This endpoint:
 *  1. Revokes the backend refresh token if a session exists.
 *  2. Explicitly expires every Auth.js cookie present in the request plus canonical names.
 *  3. Returns `200 OK` with `Cache-Control: no-store` so the browser always persists cookie deletion.
 */
export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (session?.backend) {
      const { accessToken, refreshToken } = session.backend;
      await apiVoid('/auth/logout', {
        method: 'POST',
        token: accessToken,
        body: { refreshToken },
      }).catch(() => undefined);
    }
  } catch {
    // Even if decoding the session or calling the backend fails, still clear cookies below.
  }

  const response = NextResponse.json(
    { ok: true },
    {
      status: 200,
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate, private',
        Pragma: 'no-cache',
      },
    },
  );

  const names = collectAuthCookieNames(request.cookies.getAll().map((c) => c.name));
  for (const name of names) {
    response.cookies.set(name, '', expiredAuthCookieOptions(name));
  }

  return response;
}
