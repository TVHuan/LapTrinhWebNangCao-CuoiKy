import type { EntityManager } from 'typeorm';
import { Industry } from '../../modules/meta/entities/industry.entity';
import { Location } from '../../modules/meta/entities/location.entity';
import { Skill } from '../../modules/meta/entities/skill.entity';
import { INDUSTRIES } from './data/industries';
import { LOCATIONS } from './data/locations';
import { SKILLS } from './data/skills';

export interface CatalogSeedResult {
  skills: number;
  industries: number;
  locations: number;
}

/**
 * Chỉ bổ sung mục chưa có; không ghi đè tên/quan hệ Admin đã chỉnh.
 * Không xóa rồi tạo lại, để id giữ nguyên khi tin tuyển, hồ sơ đã trỏ tới.
 * Mục bị bỏ khỏi file dữ liệu không tự xóa khỏi DB.
 */
export async function seedCatalogs(manager: EntityManager): Promise<CatalogSeedResult> {
  await manager
    .createQueryBuilder()
    .insert()
    .into(Industry)
    .values([...INDUSTRIES])
    .orIgnore()
    .execute();
  await manager
    .createQueryBuilder()
    .insert()
    .into(Location)
    .values([...LOCATIONS])
    .orIgnore()
    .execute();
  const industries = await manager.getRepository(Industry).find();
  const skills = SKILLS.map((skill) => {
    const slug = ['digital-marketing', 'seo', 'content-writing', 'photoshop'].includes(skill.slug)
      ? 'marketing-media'
      : ['english', 'japanese'].includes(skill.slug)
        ? 'education'
        : ['communication', 'teamwork'].includes(skill.slug)
          ? 'consulting'
          : 'it-software';
    const parent = industries.find((industry) => industry.slug === slug);
    if (!parent) throw new Error(`Missing seed industry: ${slug}`);
    return { ...skill, industryId: parent.id };
  });
  await manager.createQueryBuilder().insert().into(Skill).values(skills).orIgnore().execute();
  return { skills: SKILLS.length, industries: INDUSTRIES.length, locations: LOCATIONS.length };
}
