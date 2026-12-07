import 'server-only';
import type { SkillItem, IndustryItem, LocationItem, WorkModeItem } from '@ltwnc/shared';
import { apiData } from './server';
import type { Locale } from '../routes';
export async function getMeta(
  locale: Locale,
  include: readonly ('skills' | 'industries' | 'locations' | 'workModes')[] = [
    'skills',
    'industries',
    'locations',
  ],
) {
  const options = { locale, revalidate: 3600, tags: ['catalogs'] };
  const [skills, industries, locations, workModes] = await Promise.all([
    include.includes('skills') ? apiData<SkillItem[]>('/meta/skills', options) : [],
    include.includes('industries') ? apiData<IndustryItem[]>('/meta/industries', options) : [],
    include.includes('locations') ? apiData<LocationItem[]>('/meta/locations', options) : [],
    include.includes('workModes') ? apiData<WorkModeItem[]>('/meta/work-modes', options) : [],
  ]);
  return { skills, industries, locations, workModes };
}
