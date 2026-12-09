import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import {
  catalogKindSchema,
  ErrorCode,
  RevalidateTag,
  type AdminCatalogItem,
  type CatalogInput,
  type CatalogKind,
} from '@ltwnc/shared';
import { AppException } from '../../common/exceptions/app.exception';
import { RevalidateService } from '../../infrastructure/revalidate/revalidate.service';

const TABLES = {
  industries: { table: 'industries', key: 'slug' },
  skills: { table: 'skills', key: 'slug' },
  positions: { table: 'positions', key: 'slug' },
  locations: { table: 'locations', key: 'code' },
  'work-modes': { table: 'work_modes', key: 'code' },
} as const;

// Explicit references protect even the legacy join tables whose FK uses CASCADE.
const REFERENCES: Record<CatalogKind, string[]> = {
  industries: [
    'SELECT 1 FROM skills WHERE industry_id = $1',
    'SELECT 1 FROM companies WHERE industry_id = $1',
  ],
  skills: [
    'SELECT 1 FROM job_skills WHERE skill_id = $1',
    'SELECT 1 FROM candidate_skills WHERE skill_id = $1',
  ],
  positions: ['SELECT 1 FROM jobs WHERE position_id = $1'],
  locations: [
    'SELECT 1 FROM jobs WHERE location_id = $1',
    'SELECT 1 FROM companies WHERE location_id = $1',
    'SELECT 1 FROM candidate_profiles WHERE location_id = $1',
  ],
  'work-modes': ['SELECT 1 FROM jobs WHERE work_mode = $1'],
};

@Injectable()
export class CatalogAdminService {
  constructor(
    private readonly db: DataSource,
    private readonly revalidate: RevalidateService,
  ) {}

  private kind(value: string): CatalogKind {
    const result = catalogKindSchema.safeParse(value);
    if (!result.success) throw new AppException(ErrorCode.BAD_REQUEST);
    return result.data;
  }

  async list(value: string): Promise<AdminCatalogItem[]> {
    const kind = this.kind(value);
    const { table, key } = TABLES[kind];
    const hasIndustry = kind === 'skills' || kind === 'positions';
    return this.db.query(`SELECT id, ${key} AS key, name_vi AS "nameVi", name_en AS "nameEn",
      ${hasIndustry ? 'industry_id' : 'NULL::uuid'} AS "industryId" FROM ${table} ORDER BY name_vi, id`);
  }

  async save(value: string, input: CatalogInput, id?: string): Promise<AdminCatalogItem> {
    const kind = this.kind(value);
    const { table, key } = TABLES[kind];
    const hasIndustry = kind === 'skills' || kind === 'positions';
    const pattern =
      kind === 'work-modes' ? /^[A-Z0-9]+(?:_[A-Z0-9]+)*$/ : /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
    if (!pattern.test(input.key) || (kind === 'skills' && !input.industryId))
      throw new AppException(ErrorCode.BAD_REQUEST);
    const saved = await this.db.transaction(async (manager) => {
      if (id) {
        const rows: { key: string }[] = await manager.query(
          `SELECT ${key} AS key FROM ${table} WHERE id = $1 FOR UPDATE`,
          [id],
        );
        const existing = rows[0];
        if (!existing) throw new AppException(ErrorCode.NOT_FOUND);
        if (existing.key !== input.key) throw new AppException(ErrorCode.BAD_REQUEST);
      }
      if (!id) {
        // Kiểm tra trước để trả CONFLICT gọn, không để Postgres ném lỗi unique (log lỗi SQL gây nhiễu).
        const taken: unknown[] = await manager.query(
          `SELECT 1 FROM ${table} WHERE ${key} = $1 LIMIT 1`,
          [input.key],
        );
        if (taken.length) throw new AppException(ErrorCode.CONFLICT);
      }
      if (hasIndustry && input.industryId) {
        const parents: { id: string }[] = await manager.query(
          'SELECT id FROM industries WHERE id = $1 FOR KEY SHARE',
          [input.industryId],
        );
        if (!parents.length) throw new AppException(ErrorCode.INVALID_REFERENCE);
      }
      const params: unknown[] = [input.key, input.nameVi, input.nameEn];
      if (hasIndustry) params.push(input.industryId ?? null);
      const returning = `id, ${key} AS key, name_vi AS "nameVi", name_en AS "nameEn", ${hasIndustry ? 'industry_id' : 'NULL::uuid'} AS "industryId"`;
      let rows: AdminCatalogItem[];
      if (id) {
        params.push(id);
        rows = await manager.query(
          `WITH saved AS (UPDATE ${table} SET ${key}=$1, name_vi=$2, name_en=$3, updated_at=now()
          ${hasIndustry ? ', industry_id=$4' : ''} WHERE id=$${params.length} RETURNING ${returning}) SELECT * FROM saved`,
          params,
        );
      } else {
        rows = await manager.query(
          `INSERT INTO ${table}(${key},name_vi,name_en${hasIndustry ? ',industry_id' : ''})
          VALUES ($1,$2,$3${hasIndustry ? ',$4' : ''}) RETURNING ${returning}`,
          params,
        );
      }
      const row = rows[0];
      if (!row) throw new AppException(ErrorCode.INTERNAL_ERROR);
      return row;
    });
    this.revalidate.notify([RevalidateTag.CATALOGS]);
    return saved;
  }

  async remove(value: string, id: string): Promise<void> {
    const kind = this.kind(value);
    const { table, key } = TABLES[kind];
    await this.db.transaction(async (manager) => {
      const rows: { key: string }[] = await manager.query(
        `SELECT ${key} AS key FROM ${table} WHERE id=$1 FOR UPDATE`,
        [id],
      );
      const existing = rows[0];
      if (!existing) throw new AppException(ErrorCode.NOT_FOUND);
      // Legacy clients and draft creation use ONSITE when no code is supplied.
      if (kind === 'work-modes' && existing.key === 'ONSITE')
        throw new AppException(ErrorCode.CONFLICT);
      const refs = REFERENCES[kind];
      const used: { used: boolean }[] = await manager.query(
        `SELECT EXISTS(${refs.join(' UNION ALL ')}) AS used`,
        [kind === 'work-modes' ? existing.key : id],
      );
      if (!used[0] || used[0].used) throw new AppException(ErrorCode.CONFLICT);
      await manager.query(`DELETE FROM ${table} WHERE id=$1`, [id]);
    });
    this.revalidate.notify([RevalidateTag.CATALOGS]);
  }
}
