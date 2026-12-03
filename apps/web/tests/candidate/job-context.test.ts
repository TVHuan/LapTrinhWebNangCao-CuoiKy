import { describe, it, expect, vi, beforeEach } from 'vitest';
vi.mock('server-only', () => ({}));
vi.mock('@/auth', () => ({ auth: vi.fn() }));
vi.mock('@/lib/auth/require-user', () => ({ requireUser: vi.fn() }));
vi.mock('@/lib/api/server', () => ({ apiData: vi.fn() }));
import { auth } from '@/auth';
import { requireUser } from '@/lib/auth/require-user';
import { apiData } from '@/lib/api/server';
import { getJobContext } from '@/features/candidate/job-context';
import { authResponse, profile, job, id } from '../platform/fixtures';
const mockAuth = vi.mocked(auth) as unknown as ReturnType<typeof vi.fn>;
beforeEach(() => {
  vi.clearAllMocks();
  mockAuth.mockResolvedValue({ user: authResponse.user });
  vi.mocked(requireUser).mockResolvedValue({ user: authResponse.user, token: 'private' });
});
describe('uncached job personalization', () => {
  it('does not load private context for a guest', async () => {
    mockAuth.mockResolvedValue(null);
    expect(await getJobContext('vi', job.slug)).toEqual({});
    expect(apiData).not.toHaveBeenCalled();
  });
  it('does not load candidate data for another role', async () => {
    mockAuth.mockResolvedValue({ user: { role: 'RECRUITER' } });
    expect(await getJobContext('vi', job.slug)).toEqual({ role: 'RECRUITER' });
    expect(apiData).not.toHaveBeenCalled();
  });
  it('returns only browser-safe personalization and the first missing step', async () => {
    vi.mocked(apiData).mockImplementation(async (path) =>
      path.startsWith('/jobs/')
        ? { ...job, matchScore: 80, matchedSkillIds: [id], isSaved: true }
        : path === '/me/cvs'
          ? []
          : {
              ...profile,
              completion: { ...profile.completion, missingRequired: ['EDUCATION', 'SKILLS'] },
            },
    );
    const context = await getJobContext('en', job.slug);
    expect(context).toMatchObject({
      matchScore: 80,
      matchedSkillIds: [id],
      isSaved: true,
      missingStep: 'education',
      isAcceptingApplications: true,
      canApply: false,
    });
    expect(JSON.stringify(context)).not.toContain('private');
    expect(apiData).toHaveBeenCalledWith(expect.stringContaining('/jobs/'), {
      locale: 'en',
      token: 'private',
    });
  });
  it('preserves a newly closed job flag even if the public shell is cached', async () => {
    vi.mocked(apiData).mockImplementation(async (path) =>
      path.startsWith('/jobs/')
        ? { ...job, isAcceptingApplications: false }
        : path === '/me/cvs'
          ? []
          : profile,
    );
    expect((await getJobContext('vi', job.slug)).isAcceptingApplications).toBe(false);
  });
  it('reports a backend failure instead of inventing personal flags', async () => {
    vi.mocked(apiData).mockRejectedValue(new Error('Offline'));
    expect(await getJobContext('vi', job.slug)).toEqual({ role: 'CANDIDATE', error: 'Offline' });
  });
});
