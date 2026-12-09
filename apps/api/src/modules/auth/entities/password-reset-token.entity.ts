import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { AppBaseEntity } from '../../../common/entities/app-base.entity';
import { User } from '../../users/entities/user.entity';

/** Token đặt lại mật khẩu gửi qua email. Chỉ lưu SHA-256; dùng một lần, có hạn. */
@Entity('password_reset_tokens')
export class PasswordResetToken extends AppBaseEntity {
  @Index('idx_password_reset_tokens_user_id')
  @Column({ type: 'uuid' })
  userId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user?: User;

  @Index('uq_password_reset_tokens_token_hash', { unique: true })
  @Column({ type: 'char', length: 64 })
  tokenHash: string;

  @Column({ type: 'timestamptz' })
  expiresAt: Date;

  /** Lúc đã dùng hoặc bị vô hiệu (có token mới hơn); null là còn dùng được. */
  @Column({ type: 'timestamptz', nullable: true })
  usedAt: Date | null;
}
