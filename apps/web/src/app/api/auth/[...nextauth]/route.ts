import { handlers } from '@/auth';
import type { NextRequest } from 'next/server';
// Never serialize backend credentials to the browser's session endpoint.
export async function GET(request: NextRequest) {
  const response = await handlers.GET(request);
  if (!request.nextUrl.pathname.endsWith('/session')) return response;
  const session = await response.json();
  if (session) delete session.backend;
  return Response.json(session, { status: response.status, headers: response.headers });
}
export async function POST(request: NextRequest) {
  if (request.nextUrl.pathname.endsWith('/session'))
    return Response.json({ error: 'Use server actions to update session' }, { status: 403 });
  return handlers.POST(request);
}
