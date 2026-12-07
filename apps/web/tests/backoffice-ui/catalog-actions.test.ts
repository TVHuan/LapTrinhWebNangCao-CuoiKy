import { afterEach, describe, expect, it, vi } from 'vitest';
import { updateTag } from 'next/cache';
import { saveCatalogAction, deleteCatalogAction } from '@/features/admin/catalog-actions';
import { installBackend, okData } from './backend-harness';

vi.mock('server-only', () => ({}));
vi.mock('next/cache', () => ({ updateTag: vi.fn() }));
vi.mock('@/lib/auth/require-user', () => ({ requireUser: vi.fn() }));
vi.mock('@/lib/auth/session', () => ({
  getServerSession: vi.fn(async () => ({
    backend: { accessToken: 'test-admin-token' },
    user: { id: 'admin', role: 'ADMIN' },
  })),
}));

afterEach(() => {
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});
describe('Catalog server actions', () => {
  it('handles 204 deletion and invalidates the public catalog cache', async () => {
    const id = '00000000-0000-4000-8000-000000000001';
    const backend = installBackend('ADMIN', () => new Response(null, { status: 204 }));
    await expect(deleteCatalogAction('vi', 'skills', id)).resolves.toEqual({ ok: true });
    expect(backend.calls).toHaveLength(1);
    expect(backend.calls[0]).toMatchObject({
      method: 'DELETE',
      path: `/admin/catalogs/skills/${id}`,
    });
    expect(updateTag).toHaveBeenCalledWith('catalogs');
  });
  it('saves names through the protected endpoint before invalidating cache', async () => {
    const input = { key: 'marketing', nameVi: 'Marketing', nameEn: 'Marketing' };
    const row = { ...input, id: 'item', industryId: null };
    const backend = installBackend('ADMIN', () => okData(row));
    await expect(saveCatalogAction('vi', 'industries', input)).resolves.toEqual({
      ok: true,
      data: row,
    });
    expect(backend.calls[0]).toMatchObject({
      method: 'POST',
      path: '/admin/catalogs/industries',
      body: input,
    });
    expect(updateTag).toHaveBeenCalledWith('catalogs');
  });
});
