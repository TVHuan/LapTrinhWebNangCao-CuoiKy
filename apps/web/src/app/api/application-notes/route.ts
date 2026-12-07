import { z } from 'zod';
import { apiPage } from '@/lib/api/server';
import { getServerToken } from '@/components/backoffice/api-client';
import { ApiRequestError } from '@/lib/api/errors';
export async function GET(request: Request) {
  const token = await getServerToken();
  if (!token) return Response.json({ error: 'Unauthorized' }, { status: 401 });
  const query = new URL(request.url).searchParams;
  const id = query.get('id');
  if (!z.uuid().safeParse(id).success)
    return Response.json({ error: 'Invalid ID' }, { status: 400 });
  const qs = new URLSearchParams({ page: query.get('page') ?? '1', limit: '20' });
  try {
    return Response.json(await apiPage(`/recruiter/applications/${id}/notes?${qs}`, { token }), {
      headers: { 'Cache-Control': 'private, no-store' },
    });
  } catch (error) {
    return Response.json(
      { error: 'Request failed' },
      { status: error instanceof ApiRequestError ? error.statusCode : 503 },
    );
  }
}
