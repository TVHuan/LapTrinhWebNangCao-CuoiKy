import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateAiProviderSettings1796756000000 implements MigrationInterface {
  name = 'CreateAiProviderSettings1796756000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS ai_provider_settings (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        provider varchar(32) NOT NULL,
        display_name varchar(80) NOT NULL,
        model_name varchar(120) NOT NULL,
        api_key_encrypted text NULL,
        api_key_masked varchar(32) NULL,
        is_enabled boolean NOT NULL DEFAULT false,
        priority smallint NOT NULL DEFAULT 1,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX IF NOT EXISTS uq_ai_provider_settings_provider ON ai_provider_settings (provider)`,
    );

    const defaults: [string, string, string, number][] = [
      ['GEMINI', 'Google Gemini', 'gemini-2.5-flash', 1],
      ['OPENAI', 'OpenAI ChatGPT', 'gpt-4o-mini', 2],
      ['CLAUDE', 'Anthropic Claude', 'claude-3-5-sonnet-latest', 3],
    ];
    for (const [provider, displayName, modelName, priority] of defaults) {
      await queryRunner.query(
        `INSERT INTO ai_provider_settings (provider, display_name, model_name, is_enabled, priority)
         VALUES ($1, $2, $3, false, $4)
         ON CONFLICT (provider) DO NOTHING`,
        [provider, displayName, modelName, priority],
      );
    }
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS ai_provider_settings`);
  }
}
