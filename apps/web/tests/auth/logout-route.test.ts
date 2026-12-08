import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const authMock = vi.fn();
const apiVoidMock = vi.fn();

vi.mock('@/auth', () => ({
  auth: (...args: unknown[]) => authMock(...args),
}));

vi.mock('@/lib/api/server', () => ({
  apiVoid: (...args: unknown[]) => apiVoidMock(...args),
}));

import { POST } from '@/app/api/auth/logout/route';

describe('POST /api/auth/logout', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('revokes backend refresh token and expires all auth cookies including chunked HTTPS cookies', async () => {
    authMock.mockResolvedValue({
      backend: {
        accessToken: 'acc-123',
        refreshToken: 'ref-456',
      },
    });
    apiVoidMock.mockResolvedValue(undefined);

    const request = new NextRequest('https://internpath-prod-web.netlify.app/api/auth/logout', {
      method: 'POST',
      headers: {
        cookie:
          '__Secure-authjs.session-token.0=chunk0; __Secure-authjs.session-token.1=chunk1; theme=light',
      },
    });

    const response = await POST(request);
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toContain('no-store');
    expect(apiVoidMock).toHaveBeenCalledWith('/auth/logout', {
      method: 'POST',
      token: 'acc-123',
      body: { refreshToken: 'ref-456' },
    });

    const setCookies = response.headers.getSetCookie();
    expect(setCookies.some((c) => c.startsWith('__Secure-authjs.session-token=;'))).toBe(true);
    expect(setCookies.some((c) => c.startsWith('__Secure-authjs.session-token.0=;'))).toBe(true);
    expect(setCookies.some((c) => c.startsWith('__Secure-authjs.session-token.1=;'))).toBe(true);
    expect(setCookies.some((c) => c.startsWith('authjs.session-token=;'))).toBe(true);
    expect(setCookies.some((c) => c.startsWith('theme='))).toBe(false);
    expect(
      setCookies
        .filter((c) => c.startsWith('__Secure-'))
        .every((c) => c.includes('Max-Age=0') && c.includes('Secure')),
    ).toBe(true);
  });

  it('still clears cookies when auth() throws or no session exists', async () => {
    authMock.mockRejectedValue(new Error('Invalid JWT'));

    const request = new NextRequest('https://internpath-prod-web.netlify.app/api/auth/logout', {
      method: 'POST',
    });

    const response = await POST(request);
    expect(response.status).toBe(200);
    expect(apiVoidMock).not.toHaveBeenCalled();

    const setCookies = response.headers.getSetCookie();
    expect(setCookies.some((c) => c.startsWith('__Secure-authjs.session-token=;'))).toBe(true);
    expect(setCookies.some((c) => c.startsWith('authjs.session-token=;'))).toBe(true);
  });
});
