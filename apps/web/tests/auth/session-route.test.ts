import { describe, it, expect, vi } from 'vitest';
import { NextRequest } from 'next/server';
vi.mock('@/auth', () => ({ handlers: { GET: vi.fn(), POST: vi.fn() } }));
import { handlers } from '@/auth';
import { GET, POST } from '@/app/api/auth/[...nextauth]/route';
describe('browser auth session boundary', () => {
  it('never returns backend tokens to /api/auth/session', async () => {
    vi.mocked(handlers.GET).mockResolvedValue(
      Response.json({
        user: { name: 'User' },
        backend: { accessToken: 'secret', refreshToken: 'private' },
      }),
    );
    const response = await GET(new NextRequest('http://localhost/api/auth/session'));
    const body = await response.json();
    expect(body.user.name).toBe('User');
    expect(body.backend).toBeUndefined();
    expect(JSON.stringify(body)).not.toContain('secret');
  });
  it('does not allow a browser to inject replacement backend tokens', async () => {
    const response = await POST(
      new NextRequest('http://localhost/api/auth/session', {
        method: 'POST',
        body: '{"backend":{"accessToken":"evil"}}',
      }),
    );
    expect(response.status).toBe(403);
    expect(handlers.POST).not.toHaveBeenCalled();
  });
  it('delegates provider endpoints to Auth.js', async () => {
    vi.mocked(handlers.GET).mockResolvedValue(Response.json({ providers: [] }));
    expect((await GET(new NextRequest('http://localhost/api/auth/providers'))).status).toBe(200);
    vi.mocked(handlers.POST).mockResolvedValue(Response.json({ ok: true }));
    expect(
      (
        await POST(
          new NextRequest('http://localhost/api/auth/callback/credentials', { method: 'POST' }),
        )
      ).status,
    ).toBe(200);
  });
});
