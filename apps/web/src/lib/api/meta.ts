import 'server-only';
import type { SkillItem, IndustryItem, LocationItem } from '@ltwnc/shared';
import { apiData } from './server';
import type { Locale } from '../routes';
export async function getMeta(locale: Locale) {
  const [skills, industries, locations] = await Promise.all([
    apiData<SkillItem[]>('/meta/skills', { locale, revalidate: 3600 }),
    apiData<IndustryItem[]>('/meta/industries', { locale, revalidate: 3600 }),
    apiData<LocationItem[]>('/meta/locations', { locale, revalidate: 3600 }),
  ]);
  return { skills, industries, locations };
}
