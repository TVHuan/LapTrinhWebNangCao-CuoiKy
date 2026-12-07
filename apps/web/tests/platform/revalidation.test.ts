import { it, expect, vi, afterEach } from 'vitest';
vi.mock('next/cache', () => ({ revalidateTag: vi.fn() }));
import { revalidateTag } from 'next/cache';
import { POST } from '@/app/api/revalidate/route';
afterEach(() => vi.unstubAllEnvs());
it('entity invalidation stays scoped and does not evict unrelated detail/list tags', async () => {
  vi.stubEnv('REVALIDATE_SECRET', 'audit-secret-value');
  const tag = 'job:11111111-1111-4111-8111-111111111111';
  const res = await POST(
    new Request('http://localhost/api/revalidate', {
      method: 'POST',
      headers: { 'x-revalidate-secret': 'audit-secret-value' },
      body: JSON.stringify({ tags: [tag] }),
    }),
  );
  expect(res.status).toBe(200);
  expect(revalidateTag).toHaveBeenCalledExactlyOnceWith(tag, { expire: 0 });
});
