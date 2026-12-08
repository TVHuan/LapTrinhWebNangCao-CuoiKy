import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import {
  CvDocumentMode,
  type CvCanvasBlock,
  type CvStructuredContent,
  type CvTheme,
  type Locale,
} from '@ltwnc/shared';
import { AppBaseEntity } from '../../../common/entities/app-base.entity';
import { User } from '../../users/entities/user.entity';
import { CvFile } from './cv-file.entity';

/**
 * Bản thiết kế CV do ứng viên tạo/chỉnh sửa trong CV Studio (chế độ Template hoặc Canvas).
 * Khi xuất bản PDF để ứng tuyển, hệ thống tạo bản ghi `cv_files` riêng và gắn `publishedCvFileId`,
 * giữ nguyên tính bất biến (snapshot) của đơn ứng tuyển đã nộp.
 */
@Entity('cv_documents')
@Index('idx_cv_documents_candidate_id', ['candidateId'])
export class CvDocument extends AppBaseEntity {
  @Column({ type: 'uuid' })
  candidateId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'candidate_id' })
  candidate?: User;

  @Column({ type: 'varchar', length: 160 })
  title: string;

  @Column({ type: 'varchar', length: 20, default: CvDocumentMode.TEMPLATE })
  mode: CvDocumentMode;

  @Column({ type: 'varchar', length: 80, default: 'modern-emerald' })
  templateKey: string;

  @Column({ type: 'varchar', length: 8, default: 'vi' })
  locale: Locale;

  @Column({ type: 'jsonb' })
  theme: CvTheme;

  @Column({ type: 'jsonb' })
  content: CvStructuredContent;

  @Column({ type: 'jsonb', default: () => "'[]'::jsonb" })
  canvasBlocks: CvCanvasBlock[];

  @Column({ type: 'uuid', nullable: true })
  publishedCvFileId: string | null;

  @ManyToOne(() => CvFile, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'published_cv_file_id' })
  publishedCvFile?: CvFile | null;
}
