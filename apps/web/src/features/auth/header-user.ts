'use server';
import type { AuthUser } from '@ltwnc/shared';
import { getServerSession } from '@/lib/auth/session';
import { apiData } from '@/lib/api/server';
export type HeaderUser = Pick<AuthUser, 'id' | 'name' | 'role' | 'avatarUrl'>;
export async function getHeaderUser(): Promise<HeaderUser | null> {
  const session = await getServerSession();
  if (!session?.backend || session.error) return null;
  try {
    const user = await apiData<AuthUser>('/auth/me', { token: session.backend.accessToken });
    return { id: user.id, name: user.name, role: user.role, avatarUrl: user.avatarUrl };
  } catch {
    return null;
  }
}
