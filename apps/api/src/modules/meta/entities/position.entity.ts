import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { Industry } from './industry.entity';
import { LocalizedNameEntity } from './localized-name.entity';

@Entity('positions')
export class Position extends LocalizedNameEntity {
  @Index('idx_positions_industry_id')
  @Column({ type: 'uuid', nullable: true })
  industryId: string | null;

  @ManyToOne(() => Industry, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'industry_id' })
  industry?: Industry | null;

  @Index('uq_positions_slug', { unique: true })
  @Column({ type: 'varchar', length: 60 })
  slug: string;
}
