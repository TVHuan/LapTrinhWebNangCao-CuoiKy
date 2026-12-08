import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type {
  IndustryItem,
  Locale,
  LocationItem,
  PositionItem,
  SkillItem,
  WorkModeItem,
} from '@ltwnc/shared';
import { Repository } from 'typeorm';
import { Industry } from './entities/industry.entity';
import { localizedName } from './entities/localized-name.entity';
import { Location } from './entities/location.entity';
import { Position } from './entities/position.entity';
import { Skill } from './entities/skill.entity';
import { WorkModeCatalog } from './entities/work-mode.entity';

/**
 * Sắp xếp theo tên ở tầng ứng dụng bằng Intl.Collator: collation của Postgres (nhất là bản
 * alpine) xếp "Đà Nẵng" sau "Yên Bái", sai thứ tự tiếng Việt.
 */
function sortByName<T extends { name: string }>(items: T[], locale: Locale): T[] {
  const collator = new Intl.Collator(locale, { sensitivity: 'base' });
  return items.sort((a, b) => collator.compare(a.name, b.name));
}

@Injectable()
export class MetaService {
  constructor(
    @InjectRepository(Skill) private readonly skills: Repository<Skill>,
    @InjectRepository(Industry) private readonly industries: Repository<Industry>,
    @InjectRepository(Location) private readonly locations: Repository<Location>,
    @InjectRepository(WorkModeCatalog) private readonly workModes: Repository<WorkModeCatalog>,
    @InjectRepository(Position) private readonly positions: Repository<Position>,
  ) {}

  async listSkills(locale: Locale, industryId?: string): Promise<SkillItem[]> {
    const rows = await this.skills.find({ where: industryId ? { industryId } : {} });
    return sortByName(
      rows.map((row) => ({
        id: row.id,
        slug: row.slug,
        name: localizedName(row, locale),
        industryId: row.industryId,
      })),
      locale,
    );
  }

  async listIndustries(locale: Locale): Promise<IndustryItem[]> {
    const rows = await this.industries.find();
    return sortByName(
      rows.map((row) => ({ id: row.id, slug: row.slug, name: localizedName(row, locale) })),
      locale,
    );
  }

  async listLocations(locale: Locale): Promise<LocationItem[]> {
    const rows = await this.locations.find();
    return sortByName(
      rows.map((row) => ({ id: row.id, code: row.code, name: localizedName(row, locale) })),
      locale,
    );
  }

  async listWorkModes(locale: Locale): Promise<WorkModeItem[]> {
    const rows = await this.workModes.find();
    return sortByName(
      rows.map((row) => ({ id: row.id, code: row.code, name: localizedName(row, locale) })),
      locale,
    );
  }

  async listPositions(locale: Locale, industryId?: string): Promise<PositionItem[]> {
    const rows = await this.positions.find({ where: industryId ? { industryId } : {} });
    return sortByName(
      rows.map((row) => ({
        id: row.id,
        slug: row.slug,
        name: localizedName(row, locale),
        industryId: row.industryId,
      })),
      locale,
    );
  }
}
