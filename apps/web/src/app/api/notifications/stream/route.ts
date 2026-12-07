import { API_BASE_URL, getServerToken } from '@/components/backoffice/api-client';

/**
 * Server-authenticated SSE proxy to NestJS `/me/notifications/stream`.
 * Never reads tokens from query strings.
 */
export async function GET(request: Request) {
  const token = await getServerToken();
  if (!token) {
    return new Response(JSON.stringify({ message: 'Unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const controller = new AbortController();
  const abort = () => controller.abort();
  request.signal.addEventListener('abort', abort, { once: true });
  const timeout = setTimeout(abort, 15000);
  try {
    const upstream = await fetch(`${API_BASE_URL}/me/notifications/stream`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'text/event-stream',
      },
      cache: 'no-store',
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!upstream.ok || !upstream.body) {
      return new Response(null, { status: upstream.status || 502 });
    }

    return new Response(upstream.body, {
      status: 200,
      headers: {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
      },
    });
  } catch {
    return new Response(null, { status: 502 });
  } finally {
    clearTimeout(timeout);
    // The abort listener remains until disconnection to cancel the upstream body.
  }
}
