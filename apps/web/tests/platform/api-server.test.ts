import { describe, it, expect, vi, afterEach } from 'vitest';
vi.mock('server-only', () => ({}));
import { apiData, apiPage, apiVoid } from '@/lib/api/server';
import { ApiRequestError } from '@/lib/api/errors';
afterEach(() => vi.unstubAllGlobals());
describe('server API transport', () => {
  it('unwraps data and sends language, bearer and JSON body without shared cache', async () => {
    const fetch = vi.fn().mockResolvedValue(Response.json({ data: { id: 1 } }));
    vi.stubGlobal('fetch', fetch);
    expect(
      await apiData('/test', {
        method: 'POST',
        body: { name: 'Test' },
        token: 'private',
        locale: 'en',
        revalidate: 300,
      }),
    ).toEqual({ id: 1 });
    const [url, options] = fetch.mock.calls[0];
    expect(String(url)).toContain('lang=en');
    expect(options.headers.Authorization).toBe('Bearer private');
    expect(options.cache).toBe('no-store');
    expect(options.next).toBeUndefined();
    expect(options.body).toBe('{"name":"Test"}');
  });
  it('preserves pagination totals', async () => {
    const page = { data: [], meta: { total: 255, page: 2, limit: 12, totalPages: 22 } };
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json(page)));
    expect(await apiPage('/test')).toEqual(page);
  });
  it('accepts 204 without trying to parse JSON', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 204 })));
    expect(await apiVoid('/test', { method: 'DELETE' })).toBeUndefined();
  });
  it('keeps FormData multipart boundaries under fetch control', async () => {
    const fetch = vi.fn().mockResolvedValue(Response.json({ data: {} }));
    vi.stubGlobal('fetch', fetch);
    const body = new FormData();
    body.set('file', new File(['%PDF-'], 'cv.pdf', { type: 'application/pdf' }));
    await apiData('/upload', { body, method: 'POST', token: 'secret' });
    expect(fetch.mock.calls[0][1].body).toBe(body);
    expect(fetch.mock.calls[0][1].headers['Content-Type']).toBeUndefined();
  });
  it('only caches explicitly public data', async () => {
    const fetch = vi.fn().mockResolvedValue(Response.json({ data: [] }));
    vi.stubGlobal('fetch', fetch);
    await apiData('/jobs', { revalidate: 300, tags: ['jobs:list'] });
    expect(fetch.mock.calls[0][1].next).toEqual({ revalidate: 300, tags: ['jobs:list'] });
  });
  it.each([401, 403, 409, 429])('preserves structured error %s', async (status) => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        Response.json(
          {
            code: 'CONFLICT',
            message: 'Try again',
            details: [{ field: 'name', message: 'Invalid' }],
            requestId: 'req-1',
          },
          { status },
        ),
      ),
    );
    await expect(apiData('/test')).rejects.toMatchObject({
      statusCode: status,
      code: 'CONFLICT',
      details: [{ field: 'name', message: 'Invalid' }],
      requestId: 'req-1',
    });
  });
  it('handles non-JSON gateway errors', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(new Response('Unavailable', { status: 503, statusText: 'Unavailable' })),
    );
    await expect(apiData('/test')).rejects.toBeInstanceOf(ApiRequestError);
  });
  it('reports network failures without leaking request credentials', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Authorization: secret')));
    await expect(apiData('/test', { locale: 'en', token: 'secret' })).rejects.toMatchObject({
      statusCode: 503,
      code: 'NETWORK_ERROR',
      message: 'Service unavailable. Please try again.',
    });
  });
  it('public cached reads have stable headers and reject unpaginated envelopes at the boundary', async () => {
    const fetch = vi.fn().mockImplementation(async () => Response.json({ data: [] }));
    vi.stubGlobal('fetch', fetch);
    await apiData('/jobs', { revalidate: 300 });
    await apiData('/jobs', { revalidate: 300 });
    expect(fetch.mock.calls[0][1].headers).toEqual(fetch.mock.calls[1][1].headers);
    expect(fetch.mock.calls[0][1].headers['X-Request-Id']).toBeUndefined();
    await expect(apiPage('/me/recommended-jobs')).rejects.toMatchObject({
      code: 'INVALID_RESPONSE',
      statusCode: 502,
    });
  });
});
