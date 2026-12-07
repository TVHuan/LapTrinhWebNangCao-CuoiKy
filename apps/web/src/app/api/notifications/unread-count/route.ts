import { apiData } from '@/lib/api/server';
import { getServerToken } from '@/components/backoffice/api-client';
import { ApiRequestError } from '@/lib/api/errors';
export async function GET() {
  const token = await getServerToken();
  if (!token) return Response.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    return Response.json(await apiData('/me/notifications/unread-count', { token }), {
      headers: { 'Cache-Control': 'private, no-store' },
    });
  } catch (error) {
    return Response.json(
      { error: 'Request failed' },
      { status: error instanceof ApiRequestError ? error.statusCode : 503 },
    );
  }
}
