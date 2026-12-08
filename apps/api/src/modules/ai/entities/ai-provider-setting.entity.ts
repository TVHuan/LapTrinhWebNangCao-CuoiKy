import { Column, Entity, Index } from 'typeorm';
import type { AiProvider } from '@ltwnc/shared';
import { AppBaseEntity } from '../../../common/entities/app-base.entity';

@Entity('ai_provider_settings')
export class AiProviderSetting extends AppBaseEntity {
  @Index('uq_ai_provider_settings_provider', { unique: true })
  @Column({ type: 'varchar', length: 32 })
  provider: AiProvider;

  @Column({ type: 'varchar', length: 80 })
  displayName: string;

  @Column({ type: 'varchar', length: 120 })
  modelName: string;

  /** AES-256-GCM encrypted API key (`iv:tag:ciphertext` in base64). Never returned in plaintext. */
  @Column({ type: 'text', nullable: true })
  apiKeyEncrypted: string | null;

  @Column({ type: 'varchar', length: 32, nullable: true })
  apiKeyMasked: string | null;

  @Column({ type: 'boolean', default: false })
  isEnabled: boolean;

  @Column({ type: 'smallint', default: 1 })
  priority: number;
}
