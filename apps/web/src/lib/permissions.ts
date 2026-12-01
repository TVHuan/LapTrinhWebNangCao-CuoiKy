import type { UserRole } from '@/types/auth';

export type Permission =
  | 'dashboard:read'
  | 'users:read'
  | 'users:lock'
  | 'candidate:write'
  | 'recruiter:write'
  | 'admin:moderate'
  | 'settings:read';

export const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  ADMIN: ['dashboard:read', 'users:read', 'users:lock', 'admin:moderate', 'settings:read'],

  CANDIDATE: ['dashboard:read', 'settings:read', 'candidate:write'],
  RECRUITER: ['dashboard:read', 'settings:read', 'recruiter:write'],
};

export function hasPermission(role: UserRole, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].includes(permission);
}

export function hasRole(userRole: UserRole | undefined, allowedRoles: UserRole[]): boolean {
  if (!userRole) return false;

  return allowedRoles.includes(userRole);
}
