import { Injectable } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import {
  CV_DOCUMENT_MAX_COUNT,
  CV_SECTION_KEYS,
  CvDocumentMode,
  ErrorCode,
  type CreateCvDocumentInput,
  type CvDocument as CvDocumentDto,
  type CvStructuredContent,
  type CvTheme,
  type UpdateCvDocumentInput,
} from '@ltwnc/shared';
import { DataSource, Repository } from 'typeorm';
import { AppException } from '../../common/exceptions/app.exception';
import type { UploadedPdfLike } from '../../common/files/pdf-file';
import { CvsService, toCvFileDto } from './cvs.service';
import { CvDocument } from './entities/cv-document.entity';

const DEFAULT_THEME: CvTheme = {
  primaryColor: '#047857',
  fontFamily: 'sans',
  fontSize: 'md',
  lineHeight: 1.45,
};

function defaultContent(): CvStructuredContent {
  return {
    personal: {
      fullName: '',
      roleTitle: '',
      email: '',
      phone: '',
      location: '',
      website: '',
      dob: '',
      avatarUrl: '',
      summary: '',
    },
    education: [],
    experience: [],
    projects: [],
    skills: [],
    activities: [],
    certificates: [],
    sectionOrder: [...CV_SECTION_KEYS],
    hiddenSections: [],
  };
}

export function toCvDocumentDto(doc: CvDocument): CvDocumentDto {
  const activeFile =
    doc.publishedCvFile && doc.publishedCvFile.deletedAt === null
      ? toCvFileDto(doc.publishedCvFile)
      : null;
  return {
    id: doc.id,
    title: doc.title,
    mode: doc.mode,
    templateKey: doc.templateKey,
    locale: doc.locale,
    theme: doc.theme,
    content: doc.content,
    canvasBlocks: doc.canvasBlocks ?? [],
    publishedCvFileId: activeFile ? activeFile.id : null,
    publishedCvFile: activeFile,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

@Injectable()
export class CvDocumentsService {
  constructor(
    @InjectRepository(CvDocument) private readonly docs: Repository<CvDocument>,
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly cvsService: CvsService,
  ) {}

  async list(candidateId: string): Promise<CvDocumentDto[]> {
    const rows = await this.docs.find({
      where: { candidateId },
      relations: { publishedCvFile: true },
      order: { updatedAt: 'DESC', id: 'ASC' },
    });
    return rows.map(toCvDocumentDto);
  }

  async findOne(candidateId: string, id: string): Promise<CvDocumentDto> {
    const doc = await this.findOwned(candidateId, id);
    return toCvDocumentDto(doc);
  }

  async create(candidateId: string, input: CreateCvDocumentInput): Promise<CvDocumentDto> {
    const saved = await this.dataSource.transaction(async (manager) => {
      await manager.query('SELECT id FROM users WHERE id = $1 FOR UPDATE', [candidateId]);
      const repo = manager.getRepository(CvDocument);
      const count = await repo.countBy({ candidateId });
      if (count >= CV_DOCUMENT_MAX_COUNT) {
        throw new AppException(ErrorCode.CV_LIMIT_REACHED, { max: CV_DOCUMENT_MAX_COUNT });
      }
      return repo.save(
        repo.create({
          candidateId,
          title: input.title,
          mode: input.mode ?? CvDocumentMode.TEMPLATE,
          templateKey: input.templateKey ?? 'modern-emerald',
          locale: input.locale ?? 'vi',
          theme: input.theme ?? { ...DEFAULT_THEME },
          content: input.content ?? defaultContent(),
          canvasBlocks: input.canvasBlocks ?? [],
          publishedCvFileId: null,
        }),
      );
    });
    return toCvDocumentDto(saved);
  }

  async update(
    candidateId: string,
    id: string,
    input: UpdateCvDocumentInput,
  ): Promise<CvDocumentDto> {
    const doc = await this.findOwned(candidateId, id);
    if (input.title !== undefined) doc.title = input.title;
    if (input.mode !== undefined) doc.mode = input.mode;
    if (input.templateKey !== undefined) doc.templateKey = input.templateKey;
    if (input.locale !== undefined) doc.locale = input.locale;
    if (input.theme !== undefined) doc.theme = input.theme;
    if (input.content !== undefined) doc.content = input.content;
    if (input.canvasBlocks !== undefined) doc.canvasBlocks = input.canvasBlocks;
    const saved = await this.docs.save(doc);
    return toCvDocumentDto(saved);
  }

  async duplicate(candidateId: string, id: string): Promise<CvDocumentDto> {
    const source = await this.findOwned(candidateId, id);
    const suffix = source.locale === 'en' ? ' (Copy)' : ' (Bản sao)';
    const baseTitle = source.title.slice(0, Math.max(1, 160 - suffix.length));
    return this.create(candidateId, {
      title: `${baseTitle}${suffix}`,
      mode: source.mode,
      templateKey: source.templateKey,
      locale: source.locale,
      theme: structuredClone(source.theme),
      content: structuredClone(source.content),
      canvasBlocks: structuredClone(source.canvasBlocks ?? []),
    });
  }

  async remove(candidateId: string, id: string): Promise<void> {
    const doc = await this.findOwned(candidateId, id);
    await this.docs.delete(doc.id);
  }

  /**
   * Xuất bản PDF từ CV Studio vào thư viện `cv_files` để ứng viên chọn khi nộp đơn.
   * Nếu CV Studio này đã từng xuất PDF trước đó và vẫn đang tồn tại trong `cv_files`,
   * bản PDF cũ sẽ được xóa mềm trước khi lưu bản mới (đơn đã nộp vẫn giữ bản cũ)
   * để tránh tốn slot trong giới hạn 5 CV.
   */
  async publishPdf(
    candidateId: string,
    id: string,
    file: UploadedPdfLike | undefined,
  ): Promise<CvDocumentDto> {
    const doc = await this.findOwned(candidateId, id);
    const previousFileId =
      doc.publishedCvFile && doc.publishedCvFile.deletedAt === null ? doc.publishedCvFile.id : null;
    const wasDefault = Boolean(doc.publishedCvFile?.isDefault && previousFileId);

    if (previousFileId) {
      await this.cvsService.remove(candidateId, previousFileId);
    }

    const uploaded = await this.cvsService.upload(candidateId, file);
    if (wasDefault && !uploaded.isDefault) {
      await this.cvsService.setDefault(candidateId, uploaded.id);
    }

    await this.docs.update(doc.id, { publishedCvFileId: uploaded.id });
    const reloaded = await this.findOwned(candidateId, id);
    return toCvDocumentDto(reloaded);
  }

  private async findOwned(candidateId: string, id: string): Promise<CvDocument> {
    const doc = await this.docs.findOne({
      where: { id, candidateId },
      relations: { publishedCvFile: true },
    });
    if (!doc) throw new AppException(ErrorCode.NOT_FOUND);
    return doc;
  }
}
