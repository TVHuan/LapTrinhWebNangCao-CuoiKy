import { MigrationInterface, QueryRunner } from 'typeorm';

export class ManageCatalogs1796660000000 implements MigrationInterface {
  name = 'ManageCatalogs1796660000000';

  async up(q: QueryRunner): Promise<void> {
    await q.query(`CREATE TABLE work_modes (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
      code varchar(40) NOT NULL, name_vi varchar(100) NOT NULL, name_en varchar(100) NOT NULL)`);
    await q.query(`CREATE UNIQUE INDEX uq_work_modes_code ON work_modes(code)`);
    await q.query(`INSERT INTO work_modes(code,name_vi,name_en) VALUES
      ('ONSITE','Tại văn phòng','On-site'), ('REMOTE','Từ xa','Remote'), ('HYBRID','Kết hợp (Hybrid)','Hybrid')`);
    await q.query(`ALTER TABLE jobs ALTER COLUMN work_mode DROP DEFAULT`);
    await q.query(`ALTER TABLE jobs ALTER COLUMN work_mode TYPE varchar(40) USING work_mode::text`);
    await q.query(`ALTER TABLE jobs ALTER COLUMN work_mode SET DEFAULT 'ONSITE'`);
    await q.query(
      `ALTER TABLE jobs ADD CONSTRAINT fk_jobs_work_mode FOREIGN KEY(work_mode) REFERENCES work_modes(code) ON UPDATE CASCADE ON DELETE RESTRICT`,
    );
    await q.query(`ALTER TABLE skills ADD COLUMN industry_id uuid`);
    // Preserve every existing skill ID and all job/profile references.
    await q.query(`INSERT INTO industries(slug,name_vi,name_en) VALUES
      ('it-software','Công nghệ thông tin - Phần mềm','IT - Software'),
      ('marketing-media','Marketing - Truyền thông','Marketing & Media'),
      ('education','Giáo dục - Đào tạo','Education & Training'),
      ('consulting','Tư vấn','Consulting') ON CONFLICT(slug) DO NOTHING`);
    await q.query(`UPDATE skills SET industry_id = (SELECT id FROM industries WHERE slug = CASE
      WHEN skills.slug IN ('digital-marketing','seo','content-writing','photoshop') THEN 'marketing-media'
      WHEN skills.slug IN ('english','japanese') THEN 'education'
      WHEN skills.slug IN ('communication','teamwork') THEN 'consulting'
      ELSE 'it-software' END)`);
    await q.query(`ALTER TABLE skills ALTER COLUMN industry_id SET NOT NULL`);
    await q.query(
      `ALTER TABLE skills ADD CONSTRAINT fk_skills_industry FOREIGN KEY(industry_id) REFERENCES industries(id) ON DELETE RESTRICT`,
    );
    await q.query(`CREATE INDEX idx_skills_industry_id ON skills(industry_id)`);
  }

  async down(q: QueryRunner): Promise<void> {
    // A rollback cannot represent custom modes in the old enum. Stop instead of losing data.
    const custom = (await q.query(
      `SELECT count(*) FROM jobs WHERE work_mode NOT IN ('ONSITE','REMOTE','HYBRID')`,
    )) as { count: string }[];
    if (Number(custom[0]?.count))
      throw new Error('Reassign jobs using custom work modes before reverting this migration.');
    await q.query(`ALTER TABLE skills DROP COLUMN industry_id`);
    await q.query(`ALTER TABLE jobs DROP CONSTRAINT fk_jobs_work_mode`);
    await q.query(`ALTER TABLE jobs ALTER COLUMN work_mode DROP DEFAULT`);
    await q.query(
      `ALTER TABLE jobs ALTER COLUMN work_mode TYPE work_mode USING work_mode::work_mode`,
    );
    await q.query(`ALTER TABLE jobs ALTER COLUMN work_mode SET DEFAULT 'ONSITE'`);
    await q.query(`DROP TABLE work_modes`);
  }
}
