import { Column, Entity, Index } from 'typeorm';
import { LocalizedNameEntity } from './localized-name.entity';

@Entity('work_modes')
export class WorkModeCatalog extends LocalizedNameEntity {
  @Index('uq_work_modes_code', { unique: true })
  @Column({ type: 'varchar', length: 40 })
  code: string;
}
