import { it, expect, vi, beforeEach } from 'vitest';
vi.mock('server-only', () => ({}));
vi.mock('@/auth', () => ({ auth: vi.fn() }));
vi.mock('@/lib/api/server', () => ({ apiData: vi.fn() }));
import { auth } from '@/auth';
import { apiData } from '@/lib/api/server';
import { getJobContext } from '@/features/candidate/job-context';
import { authResponse, job } from '../platform/fixtures';
const session = vi.mocked(auth) as unknown as ReturnType<typeof vi.fn>;
beforeEach(() => {
  vi.clearAllMocks();
  session.mockResolvedValue({ backend: authResponse, user: authResponse.user });
});
it('guests and non-candidates do not issue candidate requests', async () => {
  session.mockResolvedValueOnce(null);
  expect(await getJobContext('en', job.slug)).toEqual({});
  session.mockResolvedValueOnce({ backend: authResponse, user: { role: 'ADMIN' } });
  expect(await getJobContext('en', job.slug)).toEqual({ role: 'ADMIN' });
  expect(apiData).not.toHaveBeenCalled();
});
it('one protected request returns lightweight context without exposing tokens', async () => {
  const context = {
    role: 'CANDIDATE',
    isSaved: true,
    canApply: false,
    missingStep: 'education',
    cvs: [],
  };
  vi.mocked(apiData).mockResolvedValue(context);
  expect(await getJobContext('en', job.slug)).toEqual(context);
  expect(apiData).toHaveBeenCalledTimes(1);
  expect(apiData).toHaveBeenCalledWith(`/me/jobs/${job.slug}/context`, {
    locale: 'en',
    token: authResponse.accessToken,
  });
});
it('network errors remain errors instead of inventing flags', async () => {
  vi.mocked(apiData).mockRejectedValue(new Error('Offline'));
  expect(await getJobContext('vi', job.slug)).toEqual({ role: 'CANDIDATE', error: 'Offline' });
});
