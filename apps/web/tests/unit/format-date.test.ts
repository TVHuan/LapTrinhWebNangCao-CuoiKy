import { describe, expect, it } from 'vitest';
import { formatDate, formatDateTime } from '@/lib/format-date';

describe('formatDate / formatDateTime', () => {
  it('pads day and month (dd/mm/yyyy) in both languages', () => {
    expect(formatDate('2027-02-22T16:59:00Z', 'vi')).toBe('22/02/2027');
    expect(formatDate('2026-12-09T03:00:00Z', 'en')).toBe('09/12/2026');
  });
  it('always uses Vietnam time, whatever the server time zone', () => {
    // 13:42 UTC = 20:42 giờ Việt Nam; 18:30 UTC ngày 9 đã sang ngày 10 ở Việt Nam.
    expect(formatDateTime('2026-12-09T13:42:33Z', 'vi')).toBe('20:42 09/12/2026');
    expect(formatDate('2026-12-09T18:30:00Z', 'vi')).toBe('10/12/2026');
  });
  it('returns an empty string for invalid input', () => {
    expect(formatDate('không phải ngày', 'vi')).toBe('');
    expect(formatDateTime('', 'en')).toBe('');
  });
});
