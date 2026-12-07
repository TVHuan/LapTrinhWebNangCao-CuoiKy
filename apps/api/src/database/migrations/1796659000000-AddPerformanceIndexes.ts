import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Indexes for the actual filter/order pairs used by list and statistics endpoints. */
export class AddPerformanceIndexes1796659000000 implements MigrationInterface {
  name = 'AddPerformanceIndexes1796659000000';
  private readonly indexes: Record<string, string> = {
    idx_notifications_user_updated: 'ON notifications (user_id, updated_at DESC, id DESC)',
    idx_notifications_unread_order:
      'ON notifications (user_id, created_at DESC, id ASC) WHERE read_at IS NULL',
    idx_applications_candidate_order: 'ON applications (candidate_id, submitted_at DESC, id ASC)',
    idx_applications_candidate_status_order:
      'ON applications (candidate_id, status, submitted_at DESC, id ASC)',
    idx_applications_job_order: 'ON applications (job_id, submitted_at DESC, id ASC)',
    idx_applications_job_status_order:
      'ON applications (job_id, status, submitted_at DESC, id ASC)',
    idx_applications_submitted_at: 'ON applications (submitted_at)',
    idx_applications_cv_file_id: 'ON applications (cv_file_id)',
    idx_refresh_tokens_expires_at: 'ON refresh_tokens (expires_at)',
    idx_jobs_company_updated_order: 'ON jobs (company_id, updated_at DESC, id ASC)',
    idx_saved_jobs_candidate_order: 'ON saved_jobs (candidate_id, created_at DESC, id ASC)',
    idx_company_translations_slug: 'ON company_translations (slug)',
  };
  async up(queryRunner: QueryRunner): Promise<void> {
    for (const [name, definition] of Object.entries(this.indexes))
      await queryRunner.query(`CREATE INDEX "${name}" ${definition}`);
  }
  async down(queryRunner: QueryRunner): Promise<void> {
    for (const name of Object.keys(this.indexes).reverse())
      await queryRunner.query(`DROP INDEX "${name}"`);
  }
}
