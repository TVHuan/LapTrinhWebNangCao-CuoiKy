import { describe, expect, it } from 'vitest';
import { formatRelativeTime } from '@/lib/relative-time';

const now = Date.parse('2026-12-09T10:00:00Z');
const ago = (ms: number) => new Date(now - ms).toISOString();

describe('formatRelativeTime', () => {
  it('formats recent times in Vietnamese and English', () => {
    expect(formatRelativeTime(ago(10_000), 'vi', now)).toBe('vừa xong');
    expect(formatRelativeTime(ago(5 * 60_000), 'vi', now)).toBe('5 phút trước');
    expect(formatRelativeTime(ago(2 * 3_600_000), 'en', now)).toBe('2 hours ago');
    expect(formatRelativeTime(ago(3 * 86_400_000), 'en', now)).toBe('3 days ago');
  });
  it('falls back to dd/mm/yyyy after a week', () => {
    expect(formatRelativeTime('2026-11-20T10:00:00Z', 'vi', now)).toBe('20/11/2026');
  });
});
