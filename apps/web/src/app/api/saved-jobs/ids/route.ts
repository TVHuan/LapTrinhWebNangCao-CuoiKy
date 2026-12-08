import type { SavedJobItem } from '@ltwnc/shared';
import { getServerSession } from '@/lib/auth/session';
import { apiPage } from '@/lib/api/server';

export async function GET() {
  const session = await getServerSession();
  if (!session?.backend || session.error) {
    return Response.json(
      { role: null, ids: [] },
      { headers: { 'Cache-Control': 'private, no-store' } },
    );
  }
  if (session.user.role !== 'CANDIDATE') {
    return Response.json(
      { role: session.user.role, ids: [] },
      { headers: { 'Cache-Control': 'private, no-store' } },
    );
  }
  try {
    const ids: string[] = [];
    let page = 1;
    let totalPages = 1;
    do {
      const result = await apiPage<SavedJobItem>(`/me/saved-jobs?page=${page}&limit=50`, {
        token: session.backend.accessToken,
        locale: 'vi',
      });
      for (const item of result.data) ids.push(item.id);
      totalPages = Math.min(result.meta.totalPages, 5);
      page += 1;
    } while (page <= totalPages);
    return Response.json(
      { role: 'CANDIDATE', ids },
      { headers: { 'Cache-Control': 'private, no-store' } },
    );
  } catch {
    return Response.json(
      { role: 'CANDIDATE', ids: [] },
      { headers: { 'Cache-Control': 'private, no-store' } },
    );
  }
}
