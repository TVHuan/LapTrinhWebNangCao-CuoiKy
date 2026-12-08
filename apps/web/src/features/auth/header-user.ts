'use server';
import type { AuthUser } from '@ltwnc/shared';
import { getServerSession } from '@/lib/auth/session';
export type HeaderUser = Pick<AuthUser, 'id' | 'name' | 'role' | 'avatarUrl'>;
export async function getHeaderUser(): Promise<HeaderUser | null> {
  const session = await getServerSession();
  if (!session?.backend || session.error) return null;
  // Display only. Protected layouts and backend guards still verify the live user.
  const user = session.backend.user;
  return { id: user.id, name: user.name, role: user.role, avatarUrl: user.avatarUrl };
}
