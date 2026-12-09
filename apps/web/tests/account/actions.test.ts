import { describe, it, expect, vi, beforeEach } from 'vitest';
vi.mock('server-only', () => ({}));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('next/navigation', () => ({
  redirect: vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT ${url}`);
  }),
}));
vi.mock('next/headers', () => ({
  headers: vi.fn(async () => new Headers({ referer: 'http://localhost:3000/vi/candidate' })),
}));
vi.mock('@/lib/api/server', () => ({ apiData: vi.fn(), apiVoid: vi.fn() }));
vi.mock('@/auth', () => ({ auth: vi.fn(), updateSession: vi.fn(), signOut: vi.fn() }));
import { redirect } from 'next/navigation';
import { apiData, apiVoid } from '@/lib/api/server';
import { auth, updateSession, signOut } from '@/auth';
import { updateAccount } from '@/features/account/actions';
import { authResponse } from '../platform/fixtures';
beforeEach(() => {
  vi.clearAllMocks();
  // auth() có nhiều overload (middleware/route handler); test chỉ cần dạng trả phiên.
  vi.mocked(auth as unknown as () => Promise<unknown>).mockResolvedValue({
    backend: { ...authResponse, accessToken: 'private' },
  });
  vi.mocked(apiData).mockResolvedValue({});
});
describe('account security and preferences', () => {
  it('saves a validated name and notification locale', async () => {
    vi.mocked(apiData).mockResolvedValue({
      ...authResponse.user,
      name: 'New Name',
      preferredLocale: 'en',
    });
    const form = new FormData();
    form.set('name', 'New Name');
    form.set('preferredLocale', 'en');
    expect((await updateAccount('vi', 'profile', {}, form)).success).toBeTruthy();
    expect(apiData).toHaveBeenCalledWith(
      '/auth/me',
      expect.objectContaining({ body: { name: 'New Name', preferredLocale: 'en' } }),
    );
    expect(updateSession).toHaveBeenCalledWith({
      user: { name: 'New Name', preferredLocale: 'en' },
    });
    expect(apiData).toHaveBeenCalledTimes(1);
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
    // Đổi xong chuyển về đúng trang đang mở để render với phiên mới, không render lại tại chỗ.
    await expect(updateAccount('vi', 'password', {}, form)).rejects.toThrow(
      'NEXT_REDIRECT /vi/candidate?passwordChanged=1',
    );
    expect(updateSession).toHaveBeenCalledWith({ backend: authResponse });
    expect(redirect).toHaveBeenCalledTimes(1);
  });
  it('supports a Google account setting its first password', async () => {
    vi.mocked(apiData).mockResolvedValue(authResponse);
    const form = new FormData();
    form.set('newPassword', 'FirstPass12');
    await expect(updateAccount('en', 'password', {}, form)).rejects.toThrow('NEXT_REDIRECT');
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
    vi.mocked(apiData).mockResolvedValue({ avatarUrl: 'https://example.test/avatar.png' });
    const form = new FormData();
    expect((await updateAccount('en', 'avatar', {}, form)).error).toBeTruthy();
    form.set('file', new File(['png'], 'avatar.png', { type: 'image/png' }));
    expect((await updateAccount('en', 'avatar', {}, form)).success).toBeTruthy();
    expect(apiData).toHaveBeenCalledWith(
      '/auth/me/avatar',
      expect.objectContaining({ body: expect.any(FormData) }),
    );
    expect(updateSession).toHaveBeenCalledWith({
      user: { avatarUrl: 'https://example.test/avatar.png' },
    });
    expect(apiData).toHaveBeenCalledTimes(1);
  });
  it('does not change the session when the backend rejects a profile update', async () => {
    vi.mocked(apiData).mockRejectedValue(new Error('Unavailable'));
    const form = new FormData();
    form.set('name', 'New Name');
    form.set('preferredLocale', 'en');
    expect((await updateAccount('en', 'profile', {}, form)).error).toBe('Unavailable');
    expect(updateSession).not.toHaveBeenCalled();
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
