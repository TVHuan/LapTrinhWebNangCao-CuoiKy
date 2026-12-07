import { describe, it, expect, vi, beforeEach } from 'vitest';
vi.mock('server-only', () => ({}));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('@/lib/auth/require-user', () => ({ requireSessionUser: vi.fn() }));
vi.mock('@/lib/api/server', () => ({ apiData: vi.fn(), apiVoid: vi.fn() }));
vi.mock('@/auth', () => ({ updateSession: vi.fn(), signOut: vi.fn() }));
import { requireSessionUser } from '@/lib/auth/require-user';
import { apiData, apiVoid } from '@/lib/api/server';
import { updateSession, signOut } from '@/auth';
import { updateAccount } from '@/features/account/actions';
import { authResponse } from '../platform/fixtures';
beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(requireSessionUser).mockResolvedValue({ user: authResponse.user, token: 'private' });
  vi.mocked(apiData).mockResolvedValue({});
});
describe('account security and preferences', () => {
  it('saves a validated name and notification locale', async () => {
    const form = new FormData();
    form.set('name', 'New Name');
    form.set('preferredLocale', 'en');
    expect((await updateAccount('vi', 'profile', {}, form)).success).toBeTruthy();
    expect(apiData).toHaveBeenCalledWith(
      '/auth/me',
      expect.objectContaining({ body: { name: 'New Name', preferredLocale: 'en' } }),
    );
  });
  it('does not mutate an invalid account name', async () => {
    const form = new FormData();
    form.set('name', 'x');
    expect((await updateAccount('en', 'profile', {}, form)).error).toBeTruthy();
    expect(apiData).not.toHaveBeenCalled();
  });
  it('updates the encrypted session with the replacement token pair after password change', async () => {
    vi.mocked(apiData).mockResolvedValue(authResponse);
    const form = new FormData();
    form.set('currentPassword', 'OldPass12');
    form.set('newPassword', 'NewPass34');
    expect((await updateAccount('vi', 'password', {}, form)).success).toBeTruthy();
    expect(updateSession).toHaveBeenCalledWith({ backend: authResponse });
  });
  it('supports a Google account setting its first password', async () => {
    vi.mocked(apiData).mockResolvedValue(authResponse);
    const form = new FormData();
    form.set('newPassword', 'FirstPass12');
    await updateAccount('en', 'password', {}, form);
    expect(apiData).toHaveBeenCalledWith(
      '/auth/me/password',
      expect.objectContaining({ body: { newPassword: 'FirstPass12' } }),
    );
  });
  it('rejects a weak new password', async () => {
    const form = new FormData();
    form.set('newPassword', '123');
    expect((await updateAccount('en', 'password', {}, form)).error).toBeTruthy();
    expect(updateSession).not.toHaveBeenCalled();
  });
  it('uploads an allowed avatar and rejects other files', async () => {
    const form = new FormData();
    expect((await updateAccount('en', 'avatar', {}, form)).error).toBeTruthy();
    form.set('file', new File(['png'], 'avatar.png', { type: 'image/png' }));
    expect((await updateAccount('en', 'avatar', {}, form)).success).toBeTruthy();
    expect(apiData).toHaveBeenCalledWith(
      '/auth/me/avatar',
      expect.objectContaining({ body: expect.any(FormData) }),
    );
  });
  it('revokes all devices before clearing the current session', async () => {
    await updateAccount('en', 'logout-all', {}, new FormData());
    expect(apiVoid).toHaveBeenCalledWith(
      '/auth/logout-all',
      expect.objectContaining({ method: 'POST', token: 'private' }),
    );
    expect(signOut).toHaveBeenCalledWith({ redirectTo: '/en/login' });
  });
  it('does not claim success or clear session when revocation fails', async () => {
    vi.mocked(apiVoid).mockRejectedValue(new Error('Unavailable'));
    const r = await updateAccount('vi', 'logout-all', {}, new FormData());
    expect(r.error).toBe('Unavailable');
    expect(signOut).not.toHaveBeenCalled();
  });
});
