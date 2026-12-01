import { describe, it, expect } from 'vitest';

import { hasPermission, hasRole } from '@/lib/permissions';

describe('RBAC permissions', () => {
  it('ADMIN should delete users', () => {
    expect(hasPermission('ADMIN', 'users:delete')).toBe(true);
  });

  it('USER should not delete users', () => {
    expect(hasPermission('USER', 'users:delete')).toBe(false);
  });

  it('USER should access dashboard', () => {
    expect(hasPermission('USER', 'dashboard:read')).toBe(true);
  });

  it('should check allowed role', () => {
    expect(hasRole('ADMIN', ['ADMIN'])).toBe(true);
  });
});
