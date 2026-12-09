import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Lịch phỏng vấn lưu trên dòng lịch sử chuyển sang INTERVIEW (thời điểm, hình thức, địa điểm/link). */
export class AddInterviewSchedule1796810000000 implements MigrationInterface {
  name = 'AddInterviewSchedule1796810000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE TYPE "public"."interview_mode" AS ENUM('ONSITE', 'ONLINE')`);
    await queryRunner.query(`
      ALTER TABLE "application_status_histories"
        ADD "interview_at" TIMESTAMP WITH TIME ZONE,
        ADD "interview_mode" "public"."interview_mode",
        ADD "interview_location" character varying(300)
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "application_status_histories"
        DROP COLUMN "interview_location",
        DROP COLUMN "interview_mode",
        DROP COLUMN "interview_at"
    `);
    await queryRunner.query(`DROP TYPE "public"."interview_mode"`);
  }
}
