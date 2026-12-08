import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { getServerSession } from '@/lib/auth/session';
import { apiVoid } from '@/lib/api/server';
import { errorMessage } from '@/lib/api/errors';
import type { Locale } from '@/lib/routes';

async function handleToggle(
  request: Request,
  context: { params: Promise<{ id: string }> },
  method: 'PUT' | 'DELETE',
) {
  const { id } = await context.params;
  if (!z.uuid().safeParse(id).success) {
    return Response.json({ error: 'Invalid ID' }, { status: 400 });
  }
  const session = await getServerSession();
  if (!session?.backend || session.error) {
    return Response.json({ error: 'Unauthorized', code: 'UNAUTHORIZED' }, { status: 401 });
  }
  if (session.user.role !== 'CANDIDATE') {
    return Response.json({ error: 'Forbidden', code: 'FORBIDDEN' }, { status: 403 });
  }

  const langParam = new URL(request.url).searchParams.get('lang');
  const locale: Locale = langParam === 'en' ? 'en' : 'vi';

  try {
    await apiVoid(`/me/saved-jobs/${id}`, {
      method,
      token: session.backend.accessToken,
      locale,
    });
    revalidatePath(`/${locale}/candidate/saved-jobs`);
    return Response.json({ ok: true });
  } catch (error) {
    return Response.json({ error: errorMessage(error) }, { status: 400 });
  }
}

export async function PUT(request: Request, context: { params: Promise<{ id: string }> }) {
  return handleToggle(request, context, 'PUT');
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  return handleToggle(request, context, 'DELETE');
}
