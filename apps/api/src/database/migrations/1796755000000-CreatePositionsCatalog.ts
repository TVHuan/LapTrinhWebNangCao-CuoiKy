import type { MigrationInterface, QueryRunner } from 'typeorm';

const DEFAULT_POSITIONS: [string, string, string][] = [
  ['frontend-developer', 'Lập trình Frontend', 'Frontend Developer'],
  ['backend-developer', 'Lập trình Backend', 'Backend Developer'],
  ['fullstack-developer', 'Lập trình Fullstack', 'Fullstack Developer'],
  ['mobile-developer', 'Lập trình Mobile', 'Mobile Developer'],
  ['data-analyst', 'Phân tích dữ liệu (Data Analyst)', 'Data Analyst'],
  ['ai-ml-engineer', 'Kỹ sư AI / Machine Learning', 'AI / ML Engineer'],
  ['qa-tester', 'Kiểm thử phần mềm (QA / Tester)', 'QA / Tester'],
  ['devops-engineer', 'Kỹ sư DevOps / Cloud', 'DevOps / Cloud Engineer'],
  ['ui-ux-designer', 'Thiết kế UI / UX', 'UI / UX Designer'],
  ['business-analyst', 'Phân tích nghiệp vụ (BA)', 'Business Analyst'],
  ['digital-marketing', 'Digital Marketing', 'Digital Marketing'],
  ['accounting-finance', 'Kế toán - Tài chính', 'Accounting & Finance'],
  ['human-resources', 'Hành chính - Nhân sự (HR)', 'Human Resources'],
  ['sales-business-dev', 'Kinh doanh / Phát triển thị trường', 'Sales & Business Dev'],
];

export class CreatePositionsCatalog1796755000000 implements MigrationInterface {
  name = 'CreatePositionsCatalog1796755000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS positions (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        slug varchar(60) NOT NULL,
        name_vi varchar(100) NOT NULL,
        name_en varchar(100) NOT NULL,
        industry_id uuid NULL REFERENCES industries(id) ON DELETE SET NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX IF NOT EXISTS uq_positions_slug ON positions (slug)`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS idx_positions_industry_id ON positions (industry_id)`,
    );

    await queryRunner.query(`
      ALTER TABLE jobs
      ADD COLUMN IF NOT EXISTS position_id uuid NULL REFERENCES positions(id) ON DELETE SET NULL
    `);
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS idx_jobs_position_id ON jobs (position_id)`,
    );

    for (const [slug, nameVi, nameEn] of DEFAULT_POSITIONS) {
      await queryRunner.query(
        `INSERT INTO positions (slug, name_vi, name_en) VALUES ($1, $2, $3) ON CONFLICT (slug) DO NOTHING`,
        [slug, nameVi, nameEn],
      );
    }
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS idx_jobs_position_id`);
    await queryRunner.query(`ALTER TABLE jobs DROP COLUMN IF EXISTS position_id`);
    await queryRunner.query(`DROP TABLE IF EXISTS positions`);
  }
}
