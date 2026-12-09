import { describe, expect, it } from 'vitest';

import { buildOrganizationJsonLd, plainExcerpt, stripLeadingHeading } from '@/lib/seo';
import { switchLocalePath } from '@/components/layouts/public/locale-switch';
import { localeFromPath } from '@/components/feedback/not-found-view';

describe('plainExcerpt', () => {
  it('removes markdown syntax', () => {
    expect(
      plainExcerpt('## Mô tả\n\n- **Viết** test case\n- Dùng [Playwright](https://x.dev) `e2e`'),
    ).toBe('Mô tả Viết test case Dùng Playwright e2e');
  });

  it('cuts at a word boundary with an ellipsis', () => {
    const text = 'Thực tập sinh kiểm thử phần mềm '.repeat(10);
    const out = plainExcerpt(text, 60) ?? '';
    expect(out.length).toBeLessThanOrEqual(60);
    expect(out.endsWith('…')).toBe(true);
    expect(out).not.toMatch(/\s…$/);
  });

  it('returns undefined for empty input', () => {
    expect(plainExcerpt(null)).toBeUndefined();
    expect(plainExcerpt('  **  ')).toBeUndefined();
  });
});

describe('stripLeadingHeading', () => {
  it('drops a first heading that repeats the section title', () => {
    expect(stripLeadingHeading('<h2>Mô tả công việc</h2><p>Nội dung</p>', 'Mô tả công việc')).toBe(
      '<p>Nội dung</p>',
    );
  });
  it('keeps other headings', () => {
    const html = '<h3>Nhiệm vụ</h3><p>x</p>';
    expect(stripLeadingHeading(html, 'Mô tả công việc')).toBe(html);
  });
});

describe('buildOrganizationJsonLd', () => {
  it('builds a schema.org Organization', () => {
    const ld = buildOrganizationJsonLd(
      {
        name: 'Lam Sơn',
        canonicalSlug: 'lam-son',
        website: 'https://lamson.vn',
        address: '18 Lê Duẩn',
        location: { name: 'Đà Nẵng' },
      },
      'vi',
    );
    expect(ld).toMatchObject({
      '@type': 'Organization',
      name: 'Lam Sơn',
      sameAs: ['https://lamson.vn'],
      address: { addressRegion: 'Đà Nẵng', addressCountry: 'VN' },
    });
    expect(ld.url).toMatch(/\/vi\/companies\/lam-son$/);
  });
});

describe('locale helpers', () => {
  it('switches the locale prefix and keeps path and query', () => {
    expect(switchLocalePath('/vi/jobs/abc', 'q=React', 'en')).toBe('/en/jobs/abc?q=React');
    expect(switchLocalePath('/vi', '', 'en')).toBe('/en');
    expect(switchLocalePath('/en/companies', '', 'vi')).toBe('/vi/companies');
  });
  it('reads the locale from a path', () => {
    expect(localeFromPath('/en/jobs/x')).toBe('en');
    expect(localeFromPath('/vi')).toBe('vi');
    expect(localeFromPath(null)).toBe('vi');
  });
});
