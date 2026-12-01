import { describe, it, expect } from 'vitest';

import { hasPermission, hasRole } from '@/lib/permissions';

describe('RBAC permissions', () => {
  it('ADMIN should lock users', () => {
    expect(hasPermission('ADMIN', 'users:lock')).toBe(true);
  });

  it('CANDIDATE should not lock users', () => {
    expect(hasPermission('CANDIDATE', 'users:lock')).toBe(false);
  });

  it('CANDIDATE should access dashboard', () => {
    expect(hasPermission('CANDIDATE', 'dashboard:read')).toBe(true);
  });

  it('should check allowed role', () => {
    expect(hasRole('ADMIN', ['ADMIN'])).toBe(true);
  });
});
