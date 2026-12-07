import 'server-only';
import type { SkillItem, IndustryItem, LocationItem } from '@ltwnc/shared';
import { apiData } from './server';
import type { Locale } from '../routes';
export async function getMeta(
  locale: Locale,
  include: readonly ('skills' | 'industries' | 'locations')[] = [
    'skills',
    'industries',
    'locations',
  ],
) {
  const [skills, industries, locations] = await Promise.all([
    include.includes('skills')
      ? apiData<SkillItem[]>('/meta/skills', { locale, revalidate: 3600 })
      : [],
    include.includes('industries')
      ? apiData<IndustryItem[]>('/meta/industries', { locale, revalidate: 3600 })
      : [],
    include.includes('locations')
      ? apiData<LocationItem[]>('/meta/locations', { locale, revalidate: 3600 })
      : [],
  ]);
  return { skills, industries, locations };
}
