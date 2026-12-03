'use server';
import type { AuthUser } from '@ltwnc/shared';
import { auth } from '@/auth';
import { apiData } from '@/lib/api/server';
export type HeaderUser = Pick<AuthUser, 'name' | 'role' | 'avatarUrl'>;
export async function getHeaderUser(): Promise<HeaderUser | null> {
  const session = await auth();
  if (!session?.backend || session.error) return null;
  try {
    const user = await apiData<AuthUser>('/auth/me', { token: session.backend.accessToken });
    return { name: user.name, role: user.role, avatarUrl: user.avatarUrl };
  } catch {
    return null;
  }
}
