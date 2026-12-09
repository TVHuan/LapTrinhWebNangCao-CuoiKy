import { describe, it, expect, vi, beforeEach } from 'vitest';
vi.mock('server-only', () => ({}));
vi.mock('next/navigation', () => ({
  redirect: vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT ${url}`);
  }),
}));
vi.mock('@/lib/api/server', () => ({ apiVoid: vi.fn() }));
import { apiVoid } from '@/lib/api/server';
import { ApiRequestError } from '@/lib/api/errors';
import { requestPasswordReset, resetPassword } from '@/features/auth/password-reset-actions';

const form = (values: Record<string, string>) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
};
const token = 'a'.repeat(86);

beforeEach(() => vi.clearAllMocks());

describe('requestPasswordReset', () => {
  it('rejects an invalid email without calling the API', async () => {
    const state = await requestPasswordReset('vi', {}, form({ email: 'khoa@student' }));
    expect(state.fields?.email).toBeTruthy();
    expect(apiVoid).not.toHaveBeenCalled();
  });

  it('always reports sent for a valid email (no account enumeration)', async () => {
    const state = await requestPasswordReset('vi', {}, form({ email: ' Khoa@Student.TEST ' }));
    expect(apiVoid).toHaveBeenCalledWith(
      '/auth/forgot-password',
      expect.objectContaining({ body: { email: 'khoa@student.test' } }),
    );
    expect(state).toEqual({ sent: true, email: 'khoa@student.test' });
  });

  it('explains rate limiting in Vietnamese', async () => {
    vi.mocked(apiVoid).mockRejectedValueOnce(new ApiRequestError(429, 'TOO_MANY_REQUESTS', 'x'));
    const state = await requestPasswordReset('vi', {}, form({ email: 'khoa@student.test' }));
    expect(state.error).toContain('quá nhiều');
  });
});

describe('resetPassword', () => {
  it('requires the confirmation to match', async () => {
    const state = await resetPassword(
      'vi',
      {},
      form({ token, newPassword: 'NewPass123', confirmPassword: 'NewPass124' }),
    );
    expect(state.fields?.confirmPassword).toBeTruthy();
    expect(apiVoid).not.toHaveBeenCalled();
  });

  it('rejects a weak password', async () => {
    const state = await resetPassword(
      'vi',
      {},
      form({ token, newPassword: 'matkhauyeu', confirmPassword: 'matkhauyeu' }),
    );
    expect(state.fields?.newPassword).toContain('8 ký tự');
  });

  it('resets then redirects to login with a success flag', async () => {
    await expect(
      resetPassword(
        'en',
        {},
        form({ token, newPassword: 'NewPass123', confirmPassword: 'NewPass123' }),
      ),
    ).rejects.toThrow('NEXT_REDIRECT /en/login?reset=1');
    expect(apiVoid).toHaveBeenCalledWith(
      '/auth/reset-password',
      expect.objectContaining({ body: { token, newPassword: 'NewPass123' } }),
    );
  });

  it('shows the API error for an expired token', async () => {
    vi.mocked(apiVoid).mockRejectedValueOnce(
      new ApiRequestError(
        400,
        'AUTH_RESET_TOKEN_INVALID',
        'Link đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.',
      ),
    );
    const state = await resetPassword(
      'vi',
      {},
      form({ token, newPassword: 'NewPass123', confirmPassword: 'NewPass123' }),
    );
    expect(state.error).toContain('hết hạn');
  });
});
