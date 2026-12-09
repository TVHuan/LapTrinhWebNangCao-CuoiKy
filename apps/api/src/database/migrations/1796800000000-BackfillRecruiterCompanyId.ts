import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Vá dữ liệu: nhà tuyển dụng sở hữu công ty nhưng users.company_id rỗng
 * (do seed showcase cũ) thì mọi API /recruiter trả 403. Gán lại theo companies.owner_id.
 * Không đổi schema nên down() không làm gì.
 */
export class BackfillRecruiterCompanyId1796800000000 implements MigrationInterface {
  name = 'BackfillRecruiterCompanyId1796800000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      UPDATE users u
         SET company_id = c.id
        FROM companies c
       WHERE c.owner_id = u.id
         AND u.role = 'RECRUITER'
         AND u.company_id IS NULL
    `);
  }

  async down(): Promise<void> {
    // Không hoàn tác: company_id đúng là trạng thái hợp lệ.
  }
}
