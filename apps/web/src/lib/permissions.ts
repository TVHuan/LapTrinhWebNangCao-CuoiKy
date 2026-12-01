import type { UserRole } from '@/types/auth';

export type Permission =
  | 'dashboard:read'
  | 'users:read'
  | 'users:create'
  | 'users:update'
  | 'users:delete'
  | 'settings:read';

export const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  ADMIN: [
    'dashboard:read',
    'users:read',
    'users:create',
    'users:update',
    'users:delete',
    'settings:read',
  ],

  USER: ['dashboard:read'],
};

export function hasPermission(role: UserRole, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].includes(permission);
}

export function hasRole(userRole: UserRole | undefined, allowedRoles: UserRole[]): boolean {
  if (!userRole) return false;

  return allowedRoles.includes(userRole);
}
