import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { NextAuthConfig } from 'next-auth';
import type { JWT } from '@auth/core/jwt';
const captured = vi.hoisted(() => ({ config: undefined as unknown as NextAuthConfig }));
vi.mock('server-only', () => ({}));
vi.mock('next-auth', () => ({
  CredentialsSignin: class extends Error {
    code = 'credentials';
  },
  default: vi.fn((config: NextAuthConfig) => {
    captured.config = config;
    return { auth: vi.fn(), handlers: {}, signIn: vi.fn(), signOut: vi.fn() };
  }),
}));
vi.mock('@/lib/api/server', () => ({ apiData: vi.fn(), apiVoid: vi.fn() }));
import '@/auth';
import { apiData, apiVoid } from '@/lib/api/server';
import { authResponse } from '../platform/fixtures';
type Callback = NonNullable<NonNullable<NextAuthConfig['callbacks']>['jwt']>;
const jwt = (args: Partial<Parameters<Callback>[0]>) =>
  captured.config.callbacks!.jwt!(args as Parameters<Callback>[0]) as Promise<JWT>;
beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(apiData).mockResolvedValue(authResponse);
  vi.mocked(apiVoid).mockResolvedValue(undefined);
});
describe('Auth.js backend token lifecycle', () => {
  it('does not refresh a healthy access token', async () => {
    const token = await jwt({ token: { backend: authResponse } });
    expect(token.backend).toEqual(authResponse);
    expect(apiData).not.toHaveBeenCalled();
  });
  it('merges display updates without replacing credentials or authorization fields', async () => {
    const token = await jwt({
      token: { backend: authResponse },
      trigger: 'update',
      session: {
        user: {
          name: 'New name',
          avatarUrl: null,
          preferredLocale: 'en',
          role: 'ADMIN',
          id: 'another-user',
          accessToken: 'fake',
        },
      },
    });
    expect(token.backend).toEqual({
      ...authResponse,
      user: { ...authResponse.user, name: 'New name', avatarUrl: null, preferredLocale: 'en' },
    });
    expect(apiData).not.toHaveBeenCalled();
  });
  it('applies profile changes after refresh so the old response cannot undo them', async () => {
    const token = await jwt({
      token: {
        backend: {
          ...authResponse,
          refreshToken: 'profile-refresh',
          accessTokenExpiresAt: '2000-01-01',
        },
      },
      trigger: 'update',
      session: { user: { name: 'New name' } },
    });
    expect(token.backend?.user.name).toBe('New name');
    expect(token.backend?.accessToken).toBe(authResponse.accessToken);
    expect(apiData).toHaveBeenCalledTimes(1);
  });
  it('does not revive a failed session through a display update', async () => {
    const token = await jwt({
      token: { backend: authResponse, error: 'SessionExpired' },
      trigger: 'update',
      session: { user: { name: 'New name' } },
    });
    expect(token.error).toBe('SessionExpired');
    expect(token.backend?.user.name).toBe(authResponse.user.name);
  });
  it('refreshes within sixty seconds, with a body containing the refresh token', async () => {
    const expiring = {
      ...authResponse,
      refreshToken: 'early-refresh-token',
      accessTokenExpiresAt: new Date(Date.now() + 30000).toISOString(),
    };
    const token = await jwt({ token: { backend: expiring } });
    expect(apiData).toHaveBeenCalledWith(
      '/auth/refresh',
      expect.objectContaining({ method: 'POST', body: { refreshToken: 'early-refresh-token' } }),
    );
    expect(token.backend?.accessToken).toBe('access-test');
  });
  it('shares concurrent refresh for the same rotating token', async () => {
    const backend = {
      ...authResponse,
      refreshToken: 'concurrent-token',
      accessTokenExpiresAt: '2000-01-01',
    };
    await Promise.all([jwt({ token: { backend } }), jwt({ token: { backend } })]);
    expect(apiData).toHaveBeenCalledTimes(1);
  });
  it('marks a failed refresh expired instead of continuing silently', async () => {
    vi.mocked(apiData).mockRejectedValue(new Error('Revoked'));
    const token = await jwt({
      token: {
        backend: {
          ...authResponse,
          refreshToken: 'revoked-token',
          accessTokenExpiresAt: '2000-01-01',
        },
      },
    });
    expect(token.error).toBe('SessionExpired');
  });
  it('accepts a new backend login and a server-only password-change update', async () => {
    expect(
      (await jwt({ token: {}, user: { id: authResponse.user.id, backend: authResponse } })).backend,
    ).toEqual(authResponse);
    expect(
      (await jwt({ token: {}, trigger: 'update', session: { backend: authResponse } })).backend,
    ).toEqual(authResponse);
  });
  it('exchanges Google id_token at the backend instead of trusting client email', async () => {
    await jwt({
      token: {},
      account: {
        provider: 'google',
        type: 'oidc',
        providerAccountId: 'google-id',
        id_token: 'verified-by-backend',
      },
    });
    expect(apiData).toHaveBeenCalledWith(
      '/auth/oauth/google',
      expect.objectContaining({ body: { idToken: 'verified-by-backend' } }),
    );
  });
  it('rejects Google without an id token', async () =>
    expect(
      (
        await jwt({
          token: {},
          account: { provider: 'google', type: 'oidc', providerAccountId: 'x' },
        })
      ).error,
    ).toBe('SessionExpired'));
  it('handles the initial empty token', async () => expect(await jwt({ token: {} })).toEqual({}));
  it('revokes the backend refresh token on sign out', async () => {
    await captured.config.events!.signOut!({ token: { backend: authResponse } });
    expect(apiVoid).toHaveBeenCalledWith(
      '/auth/logout',
      expect.objectContaining({
        token: 'access-test',
        body: { refreshToken: authResponse.refreshToken },
      }),
    );
  });
});
