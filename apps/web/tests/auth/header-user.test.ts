import { beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('@/lib/auth/session', () => ({ getServerSession: vi.fn() }));
vi.mock('@/lib/api/server', () => ({ apiData: vi.fn() }));
import { getServerSession } from '@/lib/auth/session';
import { apiData } from '@/lib/api/server';
import { getHeaderUser } from '@/features/auth/header-user';
import { authResponse } from '../platform/fixtures';

beforeEach(() => vi.clearAllMocks());

describe('public header session identity', () => {
  it('uses the session without /auth/me and exposes only header fields', async () => {
    vi.mocked(getServerSession).mockResolvedValue({ backend: authResponse } as never);
    expect(await getHeaderUser()).toEqual({
      id: authResponse.user.id,
      name: authResponse.user.name,
      role: authResponse.user.role,
      avatarUrl: authResponse.user.avatarUrl,
    });
    expect(apiData).not.toHaveBeenCalled();
  });

  it.each([null, { backend: authResponse, error: 'SessionExpired' }])(
    'shows a guest for a missing or expired session',
    async (session) => {
      vi.mocked(getServerSession).mockResolvedValue(session as never);
      expect(await getHeaderUser()).toBeNull();
      expect(apiData).not.toHaveBeenCalled();
    },
  );

  it('reads updated display fields and does not retain the previous account', async () => {
    vi.mocked(getServerSession).mockResolvedValueOnce({ backend: authResponse } as never);
    await getHeaderUser();
    vi.mocked(getServerSession).mockResolvedValueOnce({
      backend: {
        ...authResponse,
        user: {
          ...authResponse.user,
          id: 'another-user',
          name: 'Updated name',
          avatarUrl: 'https://example.test/new.png',
        },
      },
    } as never);
    expect(await getHeaderUser()).toMatchObject({
      id: 'another-user',
      name: 'Updated name',
      avatarUrl: 'https://example.test/new.png',
    });
  });
});
