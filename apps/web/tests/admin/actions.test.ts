import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Role } from '@ltwnc/shared';

vi.mock('server-only', () => ({}));
vi.mock('@/auth', () => ({ auth: vi.fn() }));
vi.mock('@/lib/auth/require-user', () => ({ requireUser: vi.fn() }));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));

import { revalidatePath } from 'next/cache';

import { auth } from '@/auth';
import {
  approveAdminCompanyAction,
  hideAdminJobAction,
  lockAdminUserAction,
  rejectAdminCompanyAction,
  unhideAdminJobAction,
  unlockAdminUserAction,
} from '@/features/admin/actions';

import { installBackend, matchOpenApi, okData } from '../backoffice-ui/backend-harness';

const mockAuth = vi.mocked(auth) as unknown as ReturnType<typeof vi.fn>;

beforeEach(() => {
  vi.clearAllMocks();
  mockAuth.mockResolvedValue({ backend: { accessToken: 'admin-token' } });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('admin server actions (T09)', () => {
  it.each([
    ['candidate', Role.CANDIDATE],
    ['recruiter', Role.RECRUITER],
  ])('%s calling an admin action is rejected with 403 before any write', async (_label, role) => {
    const { calls } = installBackend(role, () => okData({}));

    const res = await approveAdminCompanyAction('en', 'c1');

    expect(res.error).toMatchObject({ statusCode: 403, code: 'FORBIDDEN' });
    expect(calls).toHaveLength(0);
  });

  it('approve / reject send the reason trimmed and revalidate admin pages', async () => {
    const { calls } = installBackend(Role.ADMIN, () => okData({ id: 'c1' }));

    expect((await approveAdminCompanyAction('vi', 'c1')).ok).toBe(true);
    expect((await rejectAdminCompanyAction('vi', 'c1', '  Missing tax code  ')).ok).toBe(true);

    expect(calls.map((c) => c.path)).toEqual([
      '/admin/companies/c1/approve',
      '/admin/companies/c1/reject',
    ]);
    expect(calls[1].body).toEqual({ reason: 'Missing tax code' });
    expect(revalidatePath).toHaveBeenCalledWith('/vi/admin/companies');
  });

  it('reject / hide with a too-short reason fail validation and send nothing', async () => {
    const { calls } = installBackend(Role.ADMIN, () => okData({}));

    const reject = await rejectAdminCompanyAction('en', 'c1', 'no');
    const hide = await hideAdminJobAction('en', 'j1', '   ');

    expect(reject.ok).toBe(false);
    expect(hide.ok).toBe(false);
    expect(calls).toHaveLength(0);
  });

  it('hide / unhide jobs call the moderation endpoints', async () => {
    const { calls } = installBackend(Role.ADMIN, () => okData({ id: 'j1' }));

    await hideAdminJobAction('en', 'j1', 'Spam posting');
    await unhideAdminJobAction('en', 'j1');

    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([
      'PATCH /admin/jobs/j1/hide',
      'PATCH /admin/jobs/j1/unhide',
    ]);
    expect(revalidatePath).toHaveBeenCalledWith('/en/admin/jobs');
  });

  it('lockAdminUserAction refuses to lock the acting admin without calling the backend', async () => {
    const { calls } = installBackend(Role.ADMIN, () => okData({}), 'admin-1');

    const res = await lockAdminUserAction('en', 'admin-1');

    expect(res.error).toMatchObject({ statusCode: 400, code: 'CANNOT_LOCK_SELF' });
    expect(calls).toHaveLength(0);
  });

  it('lock / unlock another user succeed', async () => {
    const { calls } = installBackend(Role.ADMIN, () => okData({ id: 'u2' }), 'admin-1');

    expect((await lockAdminUserAction('en', 'u2')).ok).toBe(true);
    expect((await unlockAdminUserAction('en', 'u2')).ok).toBe(true);
    expect(calls.map((c) => c.path)).toEqual(['/admin/users/u2/lock', '/admin/users/u2/unlock']);
    expect(revalidatePath).toHaveBeenCalledWith('/en/admin/users');
  });

  it('every admin action matches the backend contract in apps/api/openapi.json', async () => {
    const { calls } = installBackend(Role.ADMIN, () => okData({}), 'admin-1');

    await approveAdminCompanyAction('en', 'c1');
    await rejectAdminCompanyAction('en', 'c1', 'Missing tax code');
    await hideAdminJobAction('en', 'j1', 'Spam posting');
    await unhideAdminJobAction('en', 'j1');
    await lockAdminUserAction('en', 'u2');
    await unlockAdminUserAction('en', 'u2');

    expect(calls.map(matchOpenApi)).toEqual([
      'PATCH /admin/companies/{id}/approve',
      'PATCH /admin/companies/{id}/reject',
      'PATCH /admin/jobs/{id}/hide',
      'PATCH /admin/jobs/{id}/unhide',
      'PATCH /admin/users/{id}/lock',
      'PATCH /admin/users/{id}/unlock',
    ]);
  });
});
