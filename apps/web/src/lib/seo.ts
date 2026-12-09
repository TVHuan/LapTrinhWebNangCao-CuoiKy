import type { Alternate } from '@ltwnc/shared';
import type { Locale } from '@/lib/routes';
export const appUrl = () => process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';
export function seoAlternates(
  kind: 'jobs' | 'companies',
  locale: Locale,
  slug: string,
  alternates: Alternate[],
) {
  const languages: Record<string, string> = Object.fromEntries(
    alternates.map((a) => [a.locale, `/${a.locale}/${kind}/${a.slug}`]),
  );
  if (alternates.length) languages['x-default'] = languages.vi ?? Object.values(languages)[0];
  return { canonical: `/${locale}/${kind}/${slug}`, languages };
}

/** Đoạn mô tả thuần chữ cho meta description: bỏ cú pháp markdown, cắt ở ranh giới từ. */
export function plainExcerpt(markdown: string | null | undefined, max = 160): string | undefined {
  if (!markdown) return undefined;
  const text = markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^\s{0,3}(#{1,6}|>|[-*+]|\d+[.)])\s+/gm, '')
    .replace(/(\*\*|__|\*|_|~~|`)/g, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!text) return undefined;
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const space = cut.lastIndexOf(' ');
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[\s,.;:–-]+$/, '')}…`;
}

/** Bỏ thẻ tiêu đề đầu tiên của HTML nếu nó lặp lại đúng tiêu đề mục bên ngoài. */
export function stripLeadingHeading(html: string, heading: string): string {
  const match = /^\s*<h[1-6][^>]*>([\s\S]*?)<\/h[1-6]>/i.exec(html);
  if (!match) return html;
  const text = (match[1] ?? '')
    .replace(/<[^>]+>/g, '')
    .trim()
    .toLocaleLowerCase('vi');
  return text === heading.trim().toLocaleLowerCase('vi') ? html.slice(match[0].length) : html;
}

/** JSON-LD schema.org Organization cho trang công ty. */
export function buildOrganizationJsonLd(
  company: {
    name: string;
    canonicalSlug: string;
    logoUrl?: string | null;
    website?: string | null;
    description?: string | null;
    address?: string | null;
    location?: { name: string } | null;
  },
  locale: Locale,
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: company.name,
    url: `${appUrl()}/${locale}/companies/${company.canonicalSlug}`,
    ...(company.logoUrl ? { logo: company.logoUrl } : {}),
    ...(company.website ? { sameAs: [company.website] } : {}),
    ...(company.description ? { description: plainExcerpt(company.description, 300) } : {}),
    ...(company.address || company.location
      ? {
          address: {
            '@type': 'PostalAddress',
            ...(company.address ? { streetAddress: company.address } : {}),
            ...(company.location ? { addressRegion: company.location.name } : {}),
            addressCountry: 'VN',
          },
        }
      : {}),
  };
}
