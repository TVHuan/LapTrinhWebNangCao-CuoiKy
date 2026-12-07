import { describe, it, expect, vi, beforeEach } from 'vitest';
vi.mock('server-only', () => ({}));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('@/lib/auth/require-user', () => ({ requireSessionUser: vi.fn() }));
vi.mock('@/lib/api/server', () => ({ apiData: vi.fn(), apiVoid: vi.fn() }));
import { requireSessionUser } from '@/lib/auth/require-user';
import { apiData, apiVoid } from '@/lib/api/server';
import { revalidatePath } from 'next/cache';
import { candidateAction, saveProfile } from '@/features/candidate/actions';
import { ApiRequestError } from '@/lib/api/errors';
import { id, authResponse, profile } from '../platform/fixtures';
beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(requireSessionUser).mockResolvedValue({ user: authResponse.user, token: 'private' });
  vi.mocked(apiData).mockResolvedValue({});
  vi.mocked(apiVoid).mockResolvedValue(undefined);
});
describe('candidate operations with async API', () => {
  it.each([
    ['save', 'PUT', '/me/saved-jobs/'],
    ['unsave', 'DELETE', '/me/saved-jobs/'],
    ['cv-delete', 'DELETE', '/me/cvs/'],
  ] as const)('%s uses the exact protected endpoint', async (operation, method, path) => {
    const state = await candidateAction('vi', operation, id, {}, new FormData());
    expect(apiVoid).toHaveBeenCalledWith(
      path + id,
      expect.objectContaining({ method, token: 'private' }),
    );
    expect(state.success).toBeTruthy();
    expect(requireSessionUser).toHaveBeenCalledWith(['CANDIDATE'], 'vi');
  });
  it.each([
    ['withdraw', 'POST', `/me/applications/${id}/withdraw`],
    ['cv-default', 'PATCH', `/me/cvs/${id}/default`],
  ] as const)('%s uses the exact protected endpoint', async (operation, method, path) => {
    await candidateAction('en', operation, id, {}, new FormData());
    expect(apiData).toHaveBeenCalledWith(
      path,
      expect.objectContaining({ method, token: 'private' }),
    );
  });
  it('validates IDs before sending an API mutation', async () => {
    expect(
      (await candidateAction('vi', 'withdraw', '../admin', {}, new FormData())).error,
    ).toBeTruthy();
    expect(apiData).not.toHaveBeenCalled();
  });
  it('propagates server auth denial instead of claiming success', async () => {
    vi.mocked(requireSessionUser).mockRejectedValue(new Error('redirect'));
    await expect(candidateAction('vi', 'save', id, {}, new FormData())).rejects.toThrow('redirect');
    expect(apiVoid).not.toHaveBeenCalled();
  });
  it('rejects applications without a selected CV', async () => {
    const r = await candidateAction('en', 'apply', id, {}, new FormData());
    expect(r.error).toContain('Choose a CV');
    expect(apiData).not.toHaveBeenCalled();
  });
  it('submits only the selected CV and cover letter, then returns the application route ID', async () => {
    vi.mocked(apiData).mockResolvedValue({ id });
    const body = new FormData();
    body.set('cvFileId', id);
    body.set('coverLetter', ' Hello team ');
    const r = await candidateAction('vi', 'apply', id, {}, body);
    expect(apiData).toHaveBeenCalledWith(
      `/jobs/${id}/applications`,
      expect.objectContaining({ body: { cvFileId: id, coverLetter: 'Hello team' } }),
    );
    expect(r.applicationId).toBe(id);
  });
  it.each(['APPLICATION_DUPLICATE', 'JOB_CLOSED', 'CONFLICT', 'PROFILE_INCOMPLETE'])(
    'does not report success on %s',
    async (code) => {
      vi.mocked(apiData).mockRejectedValue(
        new ApiRequestError(409, code, 'Cannot apply', [
          { field: 'cvFileId', message: 'Invalid CV' },
        ]),
      );
      const form = new FormData();
      form.set('cvFileId', id);
      const r = await candidateAction('vi', 'apply', id, {}, form);
      expect(r.success).toBeUndefined();
      expect(r.error).toBe('Cannot apply');
      expect(r.fields?.cvFileId).toBe('Invalid CV');
      expect(r.profileIncomplete).toBe(code === 'PROFILE_INCOMPLETE');
    },
  );
  it('requests a fresh CV download link on each invocation', async () => {
    vi.mocked(apiData).mockResolvedValue({
      url: 'https://files.example.test/signed',
      expiresAt: '2099-01-01',
    });
    for (let n = 0; n < 2; n++)
      expect((await candidateAction('vi', 'cv-download', id, {}, new FormData())).url).toContain(
        '/signed',
      );
    expect(apiData).toHaveBeenCalledTimes(2);
  });
  it('rejects invalid and missing files before upload', async () => {
    expect((await candidateAction('en', 'cv-upload', '', {}, new FormData())).error).toBeTruthy();
    const body = new FormData();
    body.set('file', new File(['bad'], 'bad.txt', { type: 'text/plain' }));
    expect((await candidateAction('vi', 'cv-upload', '', {}, body)).error).toBeTruthy();
    expect(apiData).not.toHaveBeenCalled();
  });
  it('uploads a validated PDF through FormData', async () => {
    const body = new FormData();
    body.set('file', new File(['%PDF-'], 'cv.pdf', { type: 'application/pdf' }));
    expect((await candidateAction('vi', 'cv-upload', '', {}, body)).success).toBeTruthy();
    expect(apiData).toHaveBeenCalledWith(
      '/me/cvs',
      expect.objectContaining({ method: 'POST', body: expect.any(FormData) }),
    );
  });
  it('rejects unknown steps and incomplete required profile fields', async () => {
    expect((await saveProfile('vi', 'unknown', {})).error).toBeTruthy();
    const r = await saveProfile('vi', 'basic', { headline: '', links: [] });
    expect(r.fields?.headline).toBeTruthy();
    expect(apiData).not.toHaveBeenCalled();
  });
  it('does not force optional projects and sends the complete step', async () => {
    vi.mocked(apiData).mockResolvedValue(profile);
    const r = await saveProfile('en', 'projects', { items: [] });
    expect(r.profile).toEqual(profile);
    expect(vi.mocked(revalidatePath).mock.calls).toEqual([
      ['/en/candidate'],
      ['/en/candidate/recommended-jobs'],
    ]);
    expect(apiData).toHaveBeenCalledWith(
      '/me/profile/projects',
      expect.objectContaining({ method: 'PUT', body: { items: [] } }),
    );
  });
  it('keeps field feedback from a profile server conflict', async () => {
    vi.mocked(apiData).mockRejectedValue(
      new ApiRequestError(409, 'CONFLICT', 'Try again', [
        { field: 'headline', message: 'Changed' },
      ]),
    );
    expect(
      (await saveProfile('en', 'basic', { headline: 'Developer', links: [] })).fields?.headline,
    ).toBe('Changed');
  });
});
