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
