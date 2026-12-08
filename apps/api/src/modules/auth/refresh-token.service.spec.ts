import { ErrorCode } from '@ltwnc/shared';
import type { DataSource, EntityManager, Repository } from 'typeorm';
import { User } from '../users/entities/user.entity';
import { RefreshToken } from './entities/refresh-token.entity';
import { hashRefreshToken } from './refresh-token.policy';
import { RefreshTokenService } from './refresh-token.service';

describe('RefreshTokenService revocation', () => {
  const client = { userAgent: null, ip: null };
  let rows: RefreshToken[];
  let service: RefreshTokenService;
  const matches = (row: RefreshToken, where: Partial<RefreshToken>) =>
    Object.entries(where).every(([key, value]) => row[key as keyof RefreshToken] === value);
  const manager = {
    findOneBy: jest.fn((_entity: unknown, where: Partial<RefreshToken>) =>
      Promise.resolve(rows.find((row) => matches(row, where)) ?? null),
    ),
    findOne: jest.fn((entity: unknown, options: { where: Partial<RefreshToken> }) =>
      Promise.resolve(
        entity === User
          ? { id: 'user-1' }
          : (rows.find((row) => matches(row, options.where)) ?? null),
      ),
    ),
    insert: jest.fn((_entity: unknown, data: Partial<RefreshToken>) => {
      rows.push({ revokedAt: null, replacedById: null, ...data } as RefreshToken);
      return Promise.resolve();
    }),
    update: jest.fn(
      (_entity: unknown, where: string | Partial<RefreshToken>, patch: Partial<RefreshToken>) => {
        for (const row of rows) {
          if (typeof where === 'string' ? row.id === where : matches(row, where))
            Object.assign(row, patch);
        }
        return Promise.resolve();
      },
    ),
  };
  const transaction = jest.fn(async (run: (value: EntityManager) => Promise<unknown>) =>
    run(manager as unknown as EntityManager),
  );

  beforeEach(() => {
    jest.clearAllMocks();
    rows = [
      {
        id: 'original',
        userId: 'user-1',
        familyId: 'family-1',
        tokenHash: hashRefreshToken('original'),
        expiresAt: new Date(Date.now() + 60_000),
        revokedAt: null,
        replacedById: null,
      } as RefreshToken,
    ];
    service = new RefreshTokenService(
      { manager } as unknown as Repository<RefreshToken>,
      { transaction } as unknown as DataSource,
      {
        accessSecret: 'unused',
        accessTtlSeconds: 900,
        refreshTtlSeconds: 604800,
        refreshGraceSeconds: 30,
      },
    );
  });

  it('allows concurrent-client refresh retries during grace while the session is active', async () => {
    await service.rotate('original', client);
    await expect(service.rotate('original', client)).resolves.toHaveProperty('refreshToken');
    expect(rows.filter((row) => row.revokedAt === null)).toHaveLength(2);
  });

  it.each(['session', 'all', 'external transaction'] as const)(
    'does not resurrect rotated ancestors after revoking %s',
    async (scope) => {
      const first = await service.rotate('original', client);
      const retry = await service.rotate('original', client);
      if (scope === 'session') await service.revokeSession(first.refreshToken, 'user-1');
      else
        await service.revokeAllForUser(
          'user-1',
          scope === 'external transaction' ? (manager as unknown as EntityManager) : undefined,
        );
      for (const token of ['original', first.refreshToken, retry.refreshToken]) {
        await expect(service.rotate(token, client)).rejects.toMatchObject({
          code: ErrorCode.AUTH_REFRESH_REUSED,
        });
      }
      expect(rows.every((row) => row.revokedAt !== null && row.replacedById === null)).toBe(true);
      expect(rows).toHaveLength(3);
    },
  );

  it('revokes only the selected family on logout', async () => {
    const other = await service.issueForNewSession('user-1', client);
    await service.rotate('original', client);
    await service.revokeSession('original', 'user-1');
    await expect(service.rotate(other.refreshToken, client)).resolves.toHaveProperty(
      'refreshToken',
    );
  });

  it('locks the user before the token row so refresh and revocation use a consistent lock order', async () => {
    await service.rotate('original', client);
    expect(manager.findOne.mock.calls[0]?.[0]).toBe(User);
    expect(manager.findOne.mock.calls[1]?.[0]).toBe(RefreshToken);
  });

  it('does not revoke a token owned by another user', async () => {
    await service.revokeSession('original', 'another-user');
    await expect(service.rotate('original', client)).resolves.toHaveProperty('refreshToken');
  });
});
