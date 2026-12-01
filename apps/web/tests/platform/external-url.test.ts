import { describe, it, expect } from 'vitest';
import { safeExternalUrl } from '@/lib/urls';
describe('untrusted external URLs', () => {
  it.each(['javascript:alert(1)', 'data:text/html,hi', 'file:///etc/passwd', 'invalid', null])(
    'rejects unsafe URL %s',
    (value) => expect(safeExternalUrl(value)).toBeUndefined(),
  );
  it('allows web URLs', () =>
    expect(safeExternalUrl('https://example.test/jobs')).toBe('https://example.test/jobs'));
});
