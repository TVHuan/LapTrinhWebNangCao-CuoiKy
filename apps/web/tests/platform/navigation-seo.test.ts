import { describe, it, expect } from 'vitest';
import { safeReturnTo, roleHome, isLocale, href } from '@/lib/routes';
import { seoAlternates } from '@/lib/seo';
import { cleanQuery, queryString, first } from '@/features/public/query';
import { revalidateSchema } from '@/lib/revalidate';
describe('navigation and SEO boundaries', () => {
  it.each([
    'https://evil.test',
    '//evil.test',
    '/vi/../../evil',
    '/vi/\\evil',
    '/en/%2f%2fevil',
    '/fr/jobs',
    '/vi/\nfoo',
  ])('rejects unsafe returnTo %s', (value) =>
    expect(safeReturnTo(value, '/vi/jobs')).toBe('/vi/jobs'),
  );
  it('preserves a valid local job destination and filters', () =>
    expect(safeReturnTo('/en/jobs/test?q=react#apply')).toBe('/en/jobs/test?q=react#apply'));
  it('preserves nested local return destinations used by account settings', () =>
    expect(safeReturnTo('/vi/account?returnTo=%2Fvi')).toBe('/vi/account?returnTo=%2Fvi'));
  it('routes actual backend roles', () => {
    expect(roleHome('CANDIDATE', 'vi')).toBe('/vi/candidate');
    expect(roleHome('RECRUITER', 'en')).toBe('/en/recruiter');
    expect(roleHome('ADMIN', 'vi')).toBe('/vi/admin');
    expect(href('en', '/jobs')).toBe('/en/jobs');
    expect(isLocale('fr')).toBe(false);
  });
  it('does not invent an English job translation', () => {
    const a = seoAlternates('jobs', 'vi', 'test', [{ locale: 'vi', slug: 'test' }]);
    expect(a.languages).toEqual({ vi: '/vi/jobs/test', 'x-default': '/vi/jobs/test' });
  });
  it('uses each real translated slug', () =>
    expect(
      seoAlternates('companies', 'en', 'english', [
        { locale: 'vi', slug: 'viet' },
        { locale: 'en', slug: 'english' },
      ]).languages.en,
    ).toBe('/en/companies/english'));
  it('removes blank filter options and whitelists query keys', () => {
    const query = cleanQuery({
      q: 'React & TS',
      locationId: '',
      skills: ['a', 'b'],
      untrusted: 'x',
    });
    expect(query.locationId).toBeUndefined();
    const qs = new URLSearchParams(queryString(query, ['q', 'skills']));
    expect(qs.get('q')).toBe('React & TS');
    expect(qs.getAll('skills')).toEqual(['a', 'b']);
    expect(qs.has('untrusted')).toBe(false);
    expect(first(['a', 'b'])).toBe('a');
  });
  it('allows only bounded known revalidate tags', () => {
    expect(revalidateSchema.safeParse({ tags: ['jobs:list', 'sitemap'] }).success).toBe(true);
    expect(revalidateSchema.safeParse({ tags: ['user:secret'] }).success).toBe(false);
    expect(revalidateSchema.safeParse({ tags: [] }).success).toBe(false);
    expect(revalidateSchema.safeParse({ tags: Array(101).fill('sitemap') }).success).toBe(false);
  });
});
