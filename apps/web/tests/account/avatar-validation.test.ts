import { describe, it, expect } from 'vitest';
import { validateAvatar } from '@/features/account/validation';
describe('avatar limits', () => {
  it('allows exactly two MB', () =>
    expect(validateAvatar({ type: 'image/webp', size: 2 * 1024 * 1024 }, 'en')).toBeNull());
  it.each([
    { type: 'image/png', size: 2 * 1024 * 1024 + 1 },
    { type: 'application/pdf', size: 10 },
    { type: 'image/jpeg', size: 0 },
  ])('rejects invalid avatar %j', (file) => expect(validateAvatar(file, 'vi')).toBeTruthy());
});
