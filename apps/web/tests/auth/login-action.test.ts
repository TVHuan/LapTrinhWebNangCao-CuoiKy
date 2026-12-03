import { describe, it, expect, vi, beforeEach } from 'vitest';
vi.mock('server-only', () => ({}));
vi.mock('next-auth', () => {
  class AuthError extends Error {}
  class CredentialsSignin extends AuthError {
    code = 'credentials';
  }
  return { AuthError, CredentialsSignin };
});
vi.mock('@/auth', () => ({ signIn: vi.fn(), signOut: vi.fn() }));
vi.mock('@/lib/api/server', () => ({ apiData: vi.fn() }));
vi.mock('next/navigation', () => ({
  redirect: vi.fn((url: string) => {
    throw new Error(`REDIRECT:${url}`);
  }),
}));
import { signIn } from '@/auth';
import { authenticate } from '@/features/auth/actions';
beforeEach(() => vi.clearAllMocks());
describe('login action redirect', () => {
  it('reads the newly written session only on the next request', async () => {
    const form = new FormData();
    form.set('email', 'candidate@example.test');
    form.set('password', 'TestPass123');
    await expect(authenticate('vi', 'login', {}, form)).rejects.toThrow(
      'REDIRECT:/vi/auth/continue',
    );
    expect(signIn).toHaveBeenCalledWith('credentials', {
      email: 'candidate@example.test',
      password: 'TestPass123',
      redirect: false,
    });
  });
  it('returns to a safe job detail after signing in', async () => {
    const form = new FormData();
    form.set('email', 'candidate@example.test');
    form.set('password', 'TestPass123');
    form.set('returnTo', '/en/jobs/test');
    await expect(authenticate('en', 'login', {}, form)).rejects.toThrow('REDIRECT:/en/jobs/test');
  });
  it('rejects an external return destination after signing in', async () => {
    const form = new FormData();
    form.set('email', 'candidate@example.test');
    form.set('password', 'TestPass123');
    form.set('returnTo', 'https://evil.test');
    await expect(authenticate('en', 'login', {}, form)).rejects.toThrow(
      'REDIRECT:/en/auth/continue',
    );
  });
});
