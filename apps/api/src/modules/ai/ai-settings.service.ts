import { Inject, Injectable, Optional } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import {
  aiProviderSchema,
  ErrorCode,
  type AiConnectionTestResult,
  type AiProvider,
  type AiProviderSettingItem,
  type UpdateAiProviderSettingInput,
} from '@ltwnc/shared';
import { Repository } from 'typeorm';
import { AppException } from '../../common/exceptions/app.exception';
import { aiConfig } from '../../config/ai.config';
import { jwtConfig } from '../../config/jwt.config';
import { decryptSecret, encryptSecret, maskApiKey } from './crypto/secret-cipher';
import { AiProviderSetting } from './entities/ai-provider-setting.entity';
import { MultiLlmProvider, type ActiveLlmCredential } from './providers/multi-llm.provider';

const DEFAULTS: Record<AiProvider, { displayName: string; modelName: string; priority: number }> = {
  GEMINI: { displayName: 'Google Gemini', modelName: 'gemini-2.5-flash', priority: 1 },
  OPENAI: { displayName: 'OpenAI ChatGPT', modelName: 'gpt-4o-mini', priority: 2 },
  CLAUDE: { displayName: 'Anthropic Claude', modelName: 'claude-3-5-sonnet-latest', priority: 3 },
};

function toDto(row: AiProviderSetting): AiProviderSettingItem {
  return {
    id: row.id,
    provider: row.provider,
    displayName: row.displayName,
    modelName: row.modelName,
    isEnabled: row.isEnabled,
    priority: row.priority,
    hasApiKey: Boolean(row.apiKeyEncrypted),
    apiKeyMasked: row.apiKeyMasked,
    updatedAt: row.updatedAt.toISOString(),
  };
}

@Injectable()
export class AiSettingsService {
  constructor(
    @InjectRepository(AiProviderSetting)
    private readonly repo: Repository<AiProviderSetting>,
    private readonly multiLlm: MultiLlmProvider,
    @Optional()
    @Inject(jwtConfig.KEY)
    private readonly jwtCfg?: ConfigType<typeof jwtConfig>,
    @Optional()
    @Inject(aiConfig.KEY)
    private readonly aiCfg?: ConfigType<typeof aiConfig>,
  ) {}

  private get encryptionSecret(): string {
    return (
      this.jwtCfg?.accessSecret ??
      process.env.JWT_ACCESS_SECRET ??
      'internpath-local-fallback-encryption-key-32chars'
    );
  }

  private parseProvider(raw: string): AiProvider {
    const res = aiProviderSchema.safeParse(raw.toUpperCase());
    if (!res.success) throw new AppException(ErrorCode.BAD_REQUEST);
    return res.data;
  }

  private async ensureSeeded(): Promise<AiProviderSetting[]> {
    const existing = await this.repo.find({ order: { priority: 'ASC', provider: 'ASC' } });
    const existingProviders = new Set(existing.map((r) => r.provider));
    const missing = (Object.keys(DEFAULTS) as AiProvider[]).filter(
      (p) => !existingProviders.has(p),
    );
    if (missing.length) {
      for (const p of missing) {
        const meta = DEFAULTS[p];
        await this.repo.save(
          this.repo.create({
            provider: p,
            displayName: meta.displayName,
            modelName: meta.modelName,
            isEnabled: false,
            priority: meta.priority,
            apiKeyEncrypted: null,
            apiKeyMasked: null,
          }),
        );
      }
      return this.repo.find({ order: { priority: 'ASC', provider: 'ASC' } });
    }
    return existing;
  }

  async listAdmin(): Promise<AiProviderSettingItem[]> {
    const rows = await this.ensureSeeded();
    return rows.map(toDto);
  }

  async updateProvider(
    rawProvider: string,
    input: UpdateAiProviderSettingInput,
  ): Promise<AiProviderSettingItem> {
    const provider = this.parseProvider(rawProvider);
    await this.ensureSeeded();
    const row = await this.repo.findOneBy({ provider });
    if (!row) throw new AppException(ErrorCode.NOT_FOUND);

    row.modelName = input.modelName;
    row.isEnabled = input.isEnabled;
    row.priority = input.priority;

    if (input.clearApiKey) {
      row.apiKeyEncrypted = null;
      row.apiKeyMasked = null;
      row.isEnabled = false;
    } else if (input.apiKey && input.apiKey.trim().length > 0) {
      row.apiKeyEncrypted = encryptSecret(input.apiKey.trim(), this.encryptionSecret);
      row.apiKeyMasked = maskApiKey(input.apiKey.trim());
    }

    const saved = await this.repo.save(row);
    return toDto(saved);
  }

  async testProvider(rawProvider: string): Promise<AiConnectionTestResult> {
    const provider = this.parseProvider(rawProvider);
    await this.ensureSeeded();
    const row = await this.repo.findOneBy({ provider });
    if (!row) throw new AppException(ErrorCode.NOT_FOUND);

    const apiKey = row.apiKeyEncrypted
      ? decryptSecret(row.apiKeyEncrypted, this.encryptionSecret)
      : provider === 'GEMINI'
        ? (this.aiCfg?.geminiApiKey ?? null)
        : null;

    if (!apiKey) {
      return {
        provider,
        modelName: row.modelName,
        ok: false,
        latencyMs: 0,
        message: 'Chưa cấu hình API Key cho nhà cung cấp này.',
      };
    }

    return this.multiLlm.testConnection({
      provider,
      modelName: row.modelName,
      apiKey,
    });
  }

  /**
   * Returns all enabled AI providers ordered by `priority ASC` (failover chain).
   * If none are enabled in DB, falls back to `GEMINI_API_KEY` env var if configured.
   */
  async getActiveCredentials(): Promise<ActiveLlmCredential[]> {
    const rows = await this.repo.find({
      where: { isEnabled: true },
      order: { priority: 'ASC', updatedAt: 'DESC' },
    });
    const active: ActiveLlmCredential[] = [];
    for (const row of rows) {
      if (!row.apiKeyEncrypted) continue;
      const decrypted = decryptSecret(row.apiKeyEncrypted, this.encryptionSecret);
      if (decrypted) {
        active.push({
          provider: row.provider,
          modelName: row.modelName,
          apiKey: decrypted,
        });
      }
    }

    if (active.length === 0 && this.aiCfg?.geminiApiKey) {
      active.push({
        provider: 'GEMINI',
        modelName: this.aiCfg.geminiModel,
        apiKey: this.aiCfg.geminiApiKey,
      });
    }
    return active;
  }
}
