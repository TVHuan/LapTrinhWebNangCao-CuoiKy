import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { Industry } from './industry.entity';
import { LocalizedNameEntity } from './localized-name.entity';

@Entity('skills')
export class Skill extends LocalizedNameEntity {
  @Index('idx_skills_industry_id')
  @Column({ type: 'uuid' })
  industryId: string;

  @ManyToOne(() => Industry, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'industry_id' })
  industry?: Industry;

  /** Khoá ổn định (vd `nestjs`), seed upsert theo cột này nên id không đổi khi chạy lại. */
  @Index('uq_skills_slug', { unique: true })
  @Column({ type: 'varchar', length: 60 })
  slug: string;
}
