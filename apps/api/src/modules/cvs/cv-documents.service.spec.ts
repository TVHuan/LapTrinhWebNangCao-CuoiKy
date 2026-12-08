import { CV_DOCUMENT_MAX_COUNT, CvDocumentMode, ErrorCode } from '@ltwnc/shared';
import type { DataSource, EntityManager, Repository } from 'typeorm';
import { AppException } from '../../common/exceptions/app.exception';
import type { CvsService } from './cvs.service';
import { CvDocumentsService } from './cv-documents.service';
import { CvDocument } from './entities/cv-document.entity';

function makeDoc(overrides: Partial<CvDocument> = {}): CvDocument {
  return {
    id: '11111111-1111-4111-8111-111111111111',
    candidateId: 'cand-1',
    title: 'CV Frontend Intern',
    mode: CvDocumentMode.TEMPLATE,
    templateKey: 'modern-emerald',
    locale: 'vi',
    theme: {
      primaryColor: '#047857',
      fontFamily: 'sans',
      fontSize: 'md',
      lineHeight: 1.45,
    },
    content: {
      personal: {
        fullName: 'Nguyễn An',
        roleTitle: 'Frontend Intern',
        email: 'an@example.com',
        phone: '0901234567',
        location: 'Hà Nội',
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
      sectionOrder: [
        'summary',
        'education',
        'experience',
        'projects',
        'skills',
        'activities',
        'certificates',
      ],
      hiddenSections: [],
    },
    canvasBlocks: [],
    publishedCvFileId: null,
    publishedCvFile: null,
    createdAt: new Date('2026-12-01T00:00:00.000Z'),
    updatedAt: new Date('2026-12-08T00:00:00.000Z'),
    ...overrides,
  };
}

describe('CvDocumentsService', () => {
  const createDeps = () => {
    const repo = {
      find: jest.fn(),
      findOne: jest.fn(),
      countBy: jest.fn(),
      create: jest.fn((v: Partial<CvDocument>) => makeDoc(v)),
      save: jest.fn((v: CvDocument) => Promise.resolve(v)),
      update: jest.fn(),
      delete: jest.fn(),
    } as unknown as jest.Mocked<Repository<CvDocument>>;

    const manager = {
      query: jest.fn().mockResolvedValue([]),
      getRepository: jest.fn().mockReturnValue(repo),
    } as unknown as EntityManager;

    const dataSource = {
      transaction: jest.fn(async <T>(fn: (m: EntityManager) => Promise<T>) => fn(manager)),
    } as unknown as DataSource;

    const cvsService = {
      upload: jest.fn(),
      remove: jest.fn(),
      setDefault: jest.fn(),
    } as unknown as jest.Mocked<CvsService>;

    return {
      repo,
      dataSource,
      cvsService,
      service: new CvDocumentsService(repo, dataSource, cvsService),
    };
  };

  it('tạo CV mới và chặn khi đã đạt giới hạn tối đa', async () => {
    const { repo, service } = createDeps();
    repo.countBy.mockResolvedValueOnce(0).mockResolvedValueOnce(CV_DOCUMENT_MAX_COUNT);

    const created = await service.create('cand-1', {
      title: 'CV Mới',
      mode: CvDocumentMode.TEMPLATE,
      templateKey: 'modern-emerald',
      locale: 'vi',
    });
    expect(created.title).toBe('CV Mới');

    await expect(
      service.create('cand-1', {
        title: 'CV Thứ 11',
        mode: CvDocumentMode.TEMPLATE,
        templateKey: 'modern-emerald',
        locale: 'vi',
      }),
    ).rejects.toMatchObject({ code: ErrorCode.CV_LIMIT_REACHED });
  });

  it('trả 404 khi truy cập CV không thuộc sở hữu ứng viên', async () => {
    const { repo, service } = createDeps();
    repo.findOne.mockResolvedValue(null);
    await expect(service.findOne('cand-2', 'missing-id')).rejects.toBeInstanceOf(AppException);
  });

  it('publishPdf xóa mềm bản PDF cũ của cùng CV Studio và giữ trạng thái mặc định', async () => {
    const { repo, cvsService, service } = createDeps();
    const oldFile = {
      id: 'file-old',
      originalName: 'old.pdf',
      size: 1024,
      isDefault: true,
      deletedAt: null,
      createdAt: new Date('2026-12-01T00:00:00.000Z'),
    };
    const newFile = {
      id: 'file-new',
      originalName: 'new.pdf',
      size: 2048,
      isDefault: false,
      createdAt: '2026-12-08T00:00:00.000Z',
    };
    repo.findOne
      .mockResolvedValueOnce(
        makeDoc({ publishedCvFileId: 'file-old', publishedCvFile: oldFile as never }),
      )
      .mockResolvedValueOnce(
        makeDoc({
          publishedCvFileId: 'file-new',
          publishedCvFile: {
            ...oldFile,
            id: 'file-new',
            originalName: 'new.pdf',
            size: 2048,
          } as never,
        }),
      );
    cvsService.upload.mockResolvedValue(newFile);

    const result = await service.publishPdf('cand-1', '11111111-1111-4111-8111-111111111111', {
      originalname: 'new.pdf',
      mimetype: 'application/pdf',
      size: 2048,
      buffer: Buffer.from('%PDF-1.7'),
    });

    expect(cvsService.remove).toHaveBeenCalledWith('cand-1', 'file-old');
    expect(cvsService.upload).toHaveBeenCalled();
    expect(cvsService.setDefault).toHaveBeenCalledWith('cand-1', 'file-new');
    expect(result.publishedCvFileId).toBe('file-new');
  });
});
