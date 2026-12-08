import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateCvDocuments1796710000000 implements MigrationInterface {
  name = 'CreateCvDocuments1796710000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "cv_documents" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "candidate_id" uuid NOT NULL,
        "title" character varying(160) NOT NULL,
        "mode" character varying(20) NOT NULL DEFAULT 'TEMPLATE',
        "template_key" character varying(80) NOT NULL DEFAULT 'modern-emerald',
        "locale" character varying(8) NOT NULL DEFAULT 'vi',
        "theme" jsonb NOT NULL,
        "content" jsonb NOT NULL,
        "canvas_blocks" jsonb NOT NULL DEFAULT '[]'::jsonb,
        "published_cv_file_id" uuid,
        CONSTRAINT "PK_cv_documents_id" PRIMARY KEY ("id")
      )`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_cv_documents_candidate_id" ON "cv_documents" ("candidate_id")`,
    );
    await queryRunner.query(
      `ALTER TABLE "cv_documents" ADD CONSTRAINT "FK_cv_documents_candidate_id" FOREIGN KEY ("candidate_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "cv_documents" ADD CONSTRAINT "FK_cv_documents_published_cv_file_id" FOREIGN KEY ("published_cv_file_id") REFERENCES "cv_files"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "cv_documents" DROP CONSTRAINT "FK_cv_documents_published_cv_file_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "cv_documents" DROP CONSTRAINT "FK_cv_documents_candidate_id"`,
    );
    await queryRunner.query(`DROP INDEX "public"."idx_cv_documents_candidate_id"`);
    await queryRunner.query(`DROP TABLE "cv_documents"`);
  }
}
