import { apiRequest } from '@/lib/api/server';
import { getServerToken } from '@/components/backoffice/api-client';
import { ApiRequestError } from '@/lib/api/errors';

export async function GET(request: Request) {
  const token = await getServerToken();
  if (!token) return Response.json({ error: 'Unauthorized' }, { status: 401 });
  const query = new URL(request.url).searchParams;
  const qs = new URLSearchParams();
  for (const key of ['page', 'limit', 'unread', 'lang']) {
    const value = query.get(key);
    if (value !== null) qs.set(key, value);
  }
  try {
    return Response.json(await apiRequest(`/me/notifications?${qs}`, { token }), {
      headers: { 'Cache-Control': 'private, no-store' },
    });
  } catch (error) {
    return Response.json(
      { error: 'Request failed' },
      { status: error instanceof ApiRequestError ? error.statusCode : 503 },
    );
  }
}
