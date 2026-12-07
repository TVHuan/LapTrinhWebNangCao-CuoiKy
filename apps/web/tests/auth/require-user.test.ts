import { describe, it, expect, vi, beforeEach } from 'vitest';
vi.mock('server-only', () => ({}));
vi.mock('@/auth', () => ({ auth: vi.fn() }));
vi.mock('@/lib/api/server', () => ({ apiData: vi.fn() }));
vi.mock('next/navigation', () => ({
  redirect: vi.fn((url: string) => {
    throw new Error(`REDIRECT:${url}`);
  }),
}));
import { auth } from '@/auth';
import { apiData } from '@/lib/api/server';
import { requireUser, requireVerifiedUser } from '@/lib/auth/require-user';
import { ApiRequestError } from '@/lib/api/errors';
import { authResponse } from '../platform/fixtures';
const mockAuth = vi.mocked(auth) as unknown as ReturnType<typeof vi.fn>;
beforeEach(() => {
  vi.clearAllMocks();
  mockAuth.mockResolvedValue({ backend: authResponse, user: authResponse.user });
  vi.mocked(apiData).mockResolvedValue(authResponse.user);
});
describe('server RBAC', () => {
  it('redirects unauthenticated users with a local return destination', async () => {
    mockAuth.mockResolvedValue(null);
    await expect(requireUser(['CANDIDATE'], 'en', '/en/jobs/test')).rejects.toThrow(
      'REDIRECT:/en/login?returnTo=',
    );
  });
  it('rejects an expired session', async () => {
    mockAuth.mockResolvedValue({ backend: authResponse, error: 'SessionExpired' });
    await expect(requireUser()).rejects.toThrow('REDIRECT:/vi/login');
  });
  it('reads pages from the session cookie without calling /auth/me', async () => {
    expect(await requireUser(['CANDIDATE'], 'en')).toEqual({
      user: authResponse.user,
      token: 'access-test',
    });
    expect(apiData).not.toHaveBeenCalled();
  });
  it('rejects a wrong role from the session', async () => {
    await expect(requireUser(['ADMIN'])).rejects.toThrow('REDIRECT:/unauthorized');
  });
});
describe('verified user (layouts)', () => {
  it('checks the current backend identity instead of trusting stale role claims', async () => {
    vi.mocked(apiData).mockResolvedValue({ ...authResponse.user, role: 'RECRUITER' });
    await expect(requireVerifiedUser(['CANDIDATE'])).rejects.toThrow('REDIRECT:/unauthorized');
  });
  it.each([401, 403])('handles revoked/locked user response %s', async (status) => {
    vi.mocked(apiData).mockRejectedValue(new ApiRequestError(status, 'USER_LOCKED', 'Locked'));
    await expect(requireVerifiedUser()).rejects.toThrow('REDIRECT:/vi/login?expired=1');
  });
  it('keeps transient API outages distinct from a logged-out session', async () => {
    vi.mocked(apiData).mockRejectedValue(new ApiRequestError(503, 'NETWORK_ERROR', 'Offline'));
    await expect(requireVerifiedUser()).rejects.toMatchObject({ statusCode: 503 });
  });
  it('returns the live identity and access token for an allowed role', async () => {
    expect(await requireVerifiedUser(['CANDIDATE'], 'en')).toEqual({
      user: authResponse.user,
      token: 'access-test',
    });
    expect(apiData).toHaveBeenCalledWith(
      '/auth/me',
      expect.objectContaining({ token: 'access-test' }),
    );
  });
});
