import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';
import type { AuthUser } from '@ltwnc/shared';
vi.mock('server-only', () => ({}));
vi.mock('@/auth', () => ({ auth: (callback: unknown) => callback }));
vi.mock('@/lib/api/server', () => ({ apiData: vi.fn() }));
import { config, proxy } from '@/proxy';
import { apiData } from '@/lib/api/server';
import { ApiRequestError } from '@/lib/api/errors';
import { authResponse } from './fixtures';
const run = proxy as unknown as (
  request: NextRequest & { auth: { user: AuthUser } | null },
) => Promise<Response>;
const request = (path: string, user: AuthUser | null = null) =>
  Object.assign(new NextRequest(`http://localhost:3000${path}`), { auth: user ? { user } : null });
beforeEach(() => vi.clearAllMocks());
describe('session-backed route handlers', () => {
  it.each(['/api/notifications/unread-count', '/api/saved-jobs/ids'])(
    'passes %s straight through so Auth.js can persist rotated cookies',
    async (path) => {
      const response = await run(request(path));
      expect(response.headers.get('x-middleware-next')).toBe('1');
      expect(response.headers.get('x-middleware-rewrite')).toBeNull();
      expect(apiData).not.toHaveBeenCalled();
    },
  );
  it('covers every session-backed API prefix in the matcher', () => {
    for (const prefix of [
      'notifications',
      'saved-jobs',
      'application-notes',
      'job-context',
      'jobs',
    ])
      expect(config.matcher).toContain(`/api/${prefix}/:path*`);
    expect(config.matcher.some((m: string) => m.startsWith('/api/auth'))).toBe(false);
  });
});
describe('early routing and public status codes', () => {
  it.each(['/vi/jobs/missing-zzzzzz', '/en/companies/no-translation'])(
    'returns an actual HTTP 404 before streaming %s',
    async (path) => {
      vi.mocked(apiData).mockRejectedValue(new ApiRequestError(404, 'NOT_FOUND', 'Not found'));
      const response = await run(request(path));
      expect(response.status).toBe(404);
      // Rewrite giữ ngôn ngữ và loại trang để 404 không gọi API với lang=_not-found.
      const [, locale, kind] = path.split('/');
      expect(response.headers.get('x-middleware-rewrite')).toBe(
        `http://localhost:3000/${locale}/${kind}/__khong-ton-tai__`,
      );
      expect(response.headers.get('x-robots-tag')).toContain('noindex');
    },
  );
  it('does not turn a temporary backend outage into a missing-page response', async () => {
    vi.mocked(apiData).mockRejectedValue(new ApiRequestError(503, 'NETWORK_ERROR', 'Offline'));
    expect((await run(request('/vi/jobs/test-qa1234'))).headers.get('x-middleware-next')).toBe('1');
  });
  it('returns canonical redirects with 308 before streaming', async () => {
    vi.mocked(apiData).mockResolvedValue({ canonicalSlug: 'current-qa1234' });
    const response = await run(request('/vi/jobs/old-qa1234'));
    expect(response.status).toBe(308);
    expect(response.headers.get('location')).toBe('http://localhost:3000/vi/jobs/current-qa1234');
  });
  it('requires sign-in on a direct private URL', async () => {
    const response = await run(request('/en/candidate/profile'));
    expect(response.headers.get('location')).toContain('/en/login?returnTo=');
    expect(apiData).not.toHaveBeenCalled();
  });
  it('rejects a candidate opening an admin URL', async () =>
    expect((await run(request('/vi/admin', authResponse.user))).headers.get('location')).toBe(
      'http://localhost:3000/unauthorized',
    ));
  it('only requests lightweight identity and replaces a spoofed browser identity', async () => {
    vi.mocked(apiData).mockResolvedValue({
      id: 'job-id',
      companyId: 'company-id',
      canonicalSlug: 'current-qa1234',
    });
    const req = request('/vi/jobs/current-qa1234');
    req.headers.set('x-public-page-identity', 'spoofed');
    const response = await run(req);
    expect(apiData).toHaveBeenCalledExactlyOnceWith('/jobs/current-qa1234/identity', {
      locale: 'vi',
    });
    expect(response.headers.get('x-middleware-request-x-public-page-identity')).toContain('job-id');
    expect(response.headers.get('x-middleware-request-x-public-page-identity')).not.toContain(
      'spoofed',
    );
  });
});
