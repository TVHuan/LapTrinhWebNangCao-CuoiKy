import {
  CvDocumentMode,
  ErrorCode,
  cvStructuredContentSchema,
  type LlmCvReviewOutput,
  type LlmJobMatchOutput,
} from '@ltwnc/shared';
import type { Repository } from 'typeorm';
import { AppException } from '../../common/exceptions/app.exception';
import type { CloudinaryService } from '../../infrastructure/cloudinary/cloudinary.service';
import type { CvDocument } from '../cvs/entities/cv-document.entity';
import type { CvFile } from '../cvs/entities/cv-file.entity';
import type { Job } from '../jobs/entities/job.entity';
import type { Position } from '../meta/entities/position.entity';
import type { Skill } from '../meta/entities/skill.entity';
import type { CandidateSkill } from '../profiles/entities/candidate-skill.entity';
import { AiService } from './ai.service';
import type { AiSettingsService } from './ai-settings.service';
import { extractSignalsFromRawText } from './extractors/cv-text.extractor';
import type { MultiLlmProvider } from './providers/multi-llm.provider';

/*
 * Luồng điều phối của AiService (chọn nguồn CV, gọi LLM, kiểm chứng kết quả LLM).
 * Bộ benchmark chấm điểm nằm ở ai.service.spec.ts.
 */

const CANDIDATE = 'cand-1';
const POSITIONS = [
  { id: 'pos-be', slug: 'backend', nameVi: 'Lập trình backend', nameEn: 'Backend developer' },
  { id: 'pos-fe', slug: 'frontend', nameVi: 'Lập trình frontend', nameEn: 'Frontend developer' },
];
const CV_TEXT =
  'Kinh nghiệm thực tập backend NestJS, xây dựng API, tối ưu truy vấn PostgreSQL giảm 40% thời gian. Kỹ năng: NestJS, PostgreSQL. Email a@b.vn';

const cvDoc = {
  id: 'doc-1',
  candidateId: CANDIDATE,
  mode: CvDocumentMode.TEMPLATE,
  title: 'CV Backend',
  content: cvStructuredContentSchema.parse({
    personal: { fullName: 'An', email: 'a@b.vn', summary: 'Backend' },
    skills: [{ id: 's1', name: 'NestJS' }],
  }),
  canvasBlocks: [],
} as unknown as CvDocument;

function pdfBuffer(text: string): Buffer {
  return Buffer.from(`%PDF-1.4\nBT (${text}) Tj ET\n%%EOF`, 'latin1');
}

function setup() {
  const cvDocs = { findOneBy: jest.fn() };
  const cvFiles = { findOneBy: jest.fn() };
  const jobs = { findOne: jest.fn() };
  const positions = { find: jest.fn().mockResolvedValue(POSITIONS) };
  const skills = { find: jest.fn().mockResolvedValue([]) };
  const candidateSkills = { find: jest.fn().mockResolvedValue([]) };
  const cloudinary = {
    privateDownloadUrl: jest.fn().mockReturnValue({ url: 'https://cdn.test/cv.pdf' }),
  };
  const aiSettings = { getActiveCredentials: jest.fn().mockResolvedValue([]) };
  const multiLlm = {
    reviewCvWithFailover: jest.fn(),
    evaluateJobMatchWithFailover: jest.fn(),
  };
  const service = new AiService(
    cvDocs as unknown as Repository<CvDocument>,
    cvFiles as unknown as Repository<CvFile>,
    jobs as unknown as Repository<Job>,
    positions as unknown as Repository<Position>,
    skills as unknown as Repository<Skill>,
    candidateSkills as unknown as Repository<CandidateSkill>,
    cloudinary as unknown as CloudinaryService,
    aiSettings as unknown as AiSettingsService,
    multiLlm as unknown as MultiLlmProvider,
  );
  return { service, cvDocs, cvFiles, jobs, candidateSkills, cloudinary, aiSettings, multiLlm };
}

const expectAppError = async (promise: Promise<unknown>, code: ErrorCode) => {
  const error = await promise.catch((e: unknown) => e);
  expect(error).toBeInstanceOf(AppException);
  expect((error as AppException).code).toBe(code);
};

describe('AiService – chọn nguồn CV', () => {
  afterEach(() => jest.restoreAllMocks());

  it('không gửi nguồn CV nào thì báo 400', async () => {
    const { service } = setup();
    await expectAppError(service.evaluateCv(CANDIDATE, {}, 'vi'), ErrorCode.BAD_REQUEST);
  });

  it('chấm CV từ văn bản dán vào, không có LLM thì trả kết quả chấm nội bộ', async () => {
    const { service, multiLlm } = setup();
    const result = await service.evaluateCv(CANDIDATE, { rawText: CV_TEXT }, 'vi');
    expect(result.mode).not.toBe('hybrid');
    expect(result.overallScore).toBeGreaterThan(0);
    expect(multiLlm.reviewCvWithFailover).not.toHaveBeenCalled();
  });

  it('CV soạn trên web: chỉ đọc CV của chính ứng viên, CV người khác thì 404', async () => {
    const { service, cvDocs } = setup();
    cvDocs.findOneBy.mockResolvedValueOnce(cvDoc);
    await service.evaluateCv(CANDIDATE, { cvDocumentId: 'doc-1' }, 'en');
    expect(cvDocs.findOneBy).toHaveBeenCalledWith({ id: 'doc-1', candidateId: CANDIDATE });

    cvDocs.findOneBy.mockResolvedValueOnce(null);
    await expectAppError(
      service.evaluateCv(CANDIDATE, { cvDocumentId: 'doc-x' }, 'vi'),
      ErrorCode.NOT_FOUND,
    );
  });

  it('CV file đã xoá hoặc của người khác thì 404', async () => {
    const { service, cvFiles } = setup();
    cvFiles.findOneBy.mockResolvedValue(null);
    await expectAppError(
      service.evaluateCv(CANDIDATE, { cvFileId: 'file-x' }, 'vi'),
      ErrorCode.NOT_FOUND,
    );
  });

  it('CV file xuất từ CV web: đọc thẳng CV web, không tải file', async () => {
    const { service, cvFiles, cvDocs, cloudinary } = setup();
    cvFiles.findOneBy.mockResolvedValue({ id: 'file-1', cloudinaryPublicId: 'cv/1' });
    cvDocs.findOneBy.mockResolvedValue(cvDoc);
    await service.evaluateCv(CANDIDATE, { cvFileId: 'file-1' }, 'vi');
    expect(cvDocs.findOneBy).toHaveBeenCalledWith({
      publishedCvFileId: 'file-1',
      candidateId: CANDIDATE,
    });
    expect(cloudinary.privateDownloadUrl).not.toHaveBeenCalled();
  });

  it('CV file PDF tải lên: tải bằng link ký tạm 60 giây rồi đọc chữ trong PDF', async () => {
    const { service, cvFiles, cvDocs, cloudinary } = setup();
    cvFiles.findOneBy.mockResolvedValue({ id: 'file-2', cloudinaryPublicId: 'cv/2' });
    cvDocs.findOneBy.mockResolvedValue(null);
    const fetchMock = jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      arrayBuffer: () => Promise.resolve(pdfBuffer(CV_TEXT)),
    } as unknown as Response);
    const result = await service.evaluateCv(CANDIDATE, { cvFileId: 'file-2' }, 'vi');
    expect(cloudinary.privateDownloadUrl).toHaveBeenCalledWith('cv/2', 60);
    expect(fetchMock).toHaveBeenCalledWith('https://cdn.test/cv.pdf');
    expect(result.overallScore).toBeGreaterThan(0);
  });

  it.each([
    ['kho lưu trữ trả lỗi', () => Promise.resolve({ ok: false } as Response)],
    ['mất mạng', () => Promise.reject(new Error('offline'))],
    [
      'PDF không có chữ',
      () =>
        Promise.resolve({
          ok: true,
          arrayBuffer: () => Promise.resolve(Buffer.from('')),
        } as unknown as Response),
    ],
  ])('không đọc được PDF (%s) thì dùng tên file, không làm hỏng yêu cầu', async (_c, impl) => {
    const { service, cvFiles, cvDocs } = setup();
    cvFiles.findOneBy.mockResolvedValue({
      id: 'file-3',
      cloudinaryPublicId: 'cv/3',
      originalName: 'CV Backend NestJS.pdf',
    });
    cvDocs.findOneBy.mockResolvedValue(null);
    jest.spyOn(global, 'fetch').mockImplementation(impl);
    const result = await service.evaluateCv(CANDIDATE, { cvFileId: 'file-3' }, 'vi');
    expect(result).toHaveProperty('overallScore');
  });
});

describe('AiService – kết hợp LLM', () => {
  const llmCv: LlmCvReviewOutput = {
    semanticScore: 95,
    contentScore: 90,
    readabilityScore: 10,
    summary: 'CV mạnh về backend.',
    strengths: [],
    weaknesses: ['Thiếu Docker'],
    suggestions: [],
    suggestedPositions: [
      { positionId: 'pos-fe', fitScore: 40.4, reason: 'Có chút React' },
      { positionId: 'id-bia-dat', fitScore: 99, reason: 'LLM tự bịa' },
      { positionId: 'pos-be', fitScore: 120, reason: 'Khớp backend' },
      { positionId: 'pos-be', fitScore: 50, reason: 'Trùng lặp' },
    ],
  };

  it('chỉ giữ vị trí có thật trong danh mục, bỏ trùng, kẹp điểm 0–100, xếp giảm dần', async () => {
    const { service, aiSettings, multiLlm } = setup();
    aiSettings.getActiveCredentials.mockResolvedValue([{ provider: 'OPENAI' }]);
    multiLlm.reviewCvWithFailover.mockResolvedValue({
      output: llmCv,
      provider: 'OPENAI',
      modelName: 'gpt-x',
    });
    const baseline = await service.evaluateCvSignals(
      extractSignalsFromRawText(CV_TEXT),
      POSITIONS,
      [],
      'en',
      false,
    );
    const result = await service.evaluateCv(CANDIDATE, { rawText: CV_TEXT }, 'en');

    expect(result).toMatchObject({ mode: 'hybrid', model: 'OPENAI:gpt-x' });
    expect(result.suggestedPositions).toEqual([
      expect.objectContaining({
        positionId: 'pos-be',
        fitScore: 100,
        positionName: 'Backend developer',
      }),
      expect.objectContaining({ positionId: 'pos-fe', fitScore: 40 }),
    ]);
    // Điểm lai không lệch quá 18 điểm so với chấm nội bộ dù LLM cho 95.
    expect(Math.abs(result.overallScore - baseline.overallScore)).toBeLessThanOrEqual(18);
    expect(result.readabilityScore).toBeGreaterThanOrEqual(baseline.readabilityScore - 20);
    // LLM trả mảng rỗng thì giữ nội dung của chấm nội bộ.
    expect(result.strengths).toEqual(baseline.strengths);
    expect(result.suggestions).toEqual(baseline.suggestions);
    expect(result.weaknesses).toEqual(['Thiếu Docker']);
  });

  it('LLM không cho vị trí hợp lệ nào thì giữ gợi ý của chấm nội bộ; LLM lỗi thì trả nội bộ', async () => {
    const { service, aiSettings, multiLlm } = setup();
    aiSettings.getActiveCredentials.mockResolvedValue([{ provider: 'GEMINI' }]);
    multiLlm.reviewCvWithFailover.mockResolvedValueOnce({
      output: {
        ...llmCv,
        strengths: ['NestJS'],
        suggestions: [
          { section: 'Kỹ năng', issue: 'Thiếu', recommendation: 'Bổ sung', priority: 'LOW' },
        ],
        weaknesses: [],
        suggestedPositions: [{ positionId: 'khong-co', fitScore: 90, reason: 'bịa đặt' }],
      },
      provider: 'GEMINI',
      modelName: 'g',
    });
    const hybrid = await service.evaluateCv(CANDIDATE, { rawText: CV_TEXT }, 'vi');
    expect(hybrid.strengths).toEqual(['NestJS']);
    expect(
      hybrid.suggestedPositions.every((p) => POSITIONS.some((x) => x.id === p.positionId)),
    ).toBe(true);

    multiLlm.reviewCvWithFailover.mockResolvedValueOnce(null);
    const fallback = await service.evaluateCv(CANDIDATE, { rawText: CV_TEXT }, 'vi');
    expect(fallback.mode).not.toBe('hybrid');
  });
});

describe('AiService – độ phù hợp với tin tuyển dụng', () => {
  const skill = (id: string, nameVi: string, nameEn: string, slug: string) =>
    ({ id, nameVi, nameEn, slug }) as Skill;
  const job = {
    id: 'job-1',
    translations: [
      { locale: 'vi', title: 'Thực tập backend', description: 'Xây API', requirements: 'NestJS' },
      { locale: 'en', title: 'Backend intern', description: 'Build APIs', requirements: 'NestJS' },
    ],
    skills: [
      { skillId: 'sk-1', isRequired: true, skill: skill('sk-1', 'NestJS', 'NestJS', 'nestjs') },
      { skillId: 'sk-2', isRequired: false, skill: skill('sk-2', 'Docker', 'Docker', 'docker') },
      { skillId: 'sk-3', isRequired: true, skill: null },
    ],
    position: { slug: 'backend', nameVi: 'Lập trình backend', nameEn: 'Backend developer' },
  };

  it('tin không tồn tại thì 404', async () => {
    const { service, jobs } = setup();
    jobs.findOne.mockResolvedValue(null);
    await expectAppError(
      service.evaluateJobMatch(CANDIDATE, { jobId: 'x', rawText: CV_TEXT }, 'vi'),
      ErrorCode.NOT_FOUND,
    );
  });

  it('dựng ngữ cảnh tin theo ngôn ngữ, tách kỹ năng bắt buộc/ưu tiên, đánh dấu kỹ năng đã có', async () => {
    const { service, jobs, candidateSkills, aiSettings, multiLlm } = setup();
    jobs.findOne.mockResolvedValue(job);
    candidateSkills.find.mockResolvedValue([{ skillId: 'sk-1' }]);
    aiSettings.getActiveCredentials.mockResolvedValue([{ provider: 'CLAUDE' }]);
    const llm: LlmJobMatchOutput = {
      semanticScore: 80.6,
      summary: 'Khá phù hợp với vị trí.',
      strengths: [],
      gaps: ['Docker'],
      recommendations: [],
    };
    multiLlm.evaluateJobMatchWithFailover.mockResolvedValue({
      output: llm,
      provider: 'CLAUDE',
      modelName: 'claude-x',
    });

    const result = await service.evaluateJobMatch(
      CANDIDATE,
      { jobId: 'job-1', rawText: CV_TEXT },
      'en',
    );
    expect(multiLlm.evaluateJobMatchWithFailover).toHaveBeenCalledWith(
      expect.anything(),
      expect.any(String),
      expect.objectContaining({
        jobTitle: 'Backend intern',
        requiredSkills: ['NestJS'],
        preferredSkills: ['Docker'],
        profileSkills: ['NestJS'],
        positionSlug: 'backend',
        positionName: 'Backend developer',
        skillAliases: {
          NestJS: ['NestJS', 'NestJS', 'nestjs'],
          Docker: ['Docker', 'Docker', 'docker'],
        },
      }),
      expect.anything(),
      'en',
    );
    expect(result).toMatchObject({
      mode: 'hybrid',
      model: 'CLAUDE:claude-x',
      semanticScore: 81,
      gaps: ['Docker'],
    });
    expect(result.strengths.length).toBeGreaterThan(0);
  });

  it('tin thiếu bản dịch, kỹ năng, vị trí vẫn chấm được; CV tải lên phải là PDF hợp lệ', async () => {
    const { service, jobs, multiLlm } = setup();
    jobs.findOne.mockResolvedValue({
      id: 'job-2',
      translations: [],
      skills: undefined,
      position: null,
    });

    const upload = {
      originalname: 'cv.pdf',
      mimetype: 'application/pdf',
      size: 100,
      buffer: pdfBuffer(CV_TEXT),
    };
    const result = await service.evaluateJobMatch(CANDIDATE, { jobId: 'job-2' }, 'vi', upload);
    expect(result).toHaveProperty('overallScore');
    expect(multiLlm.evaluateJobMatchWithFailover).not.toHaveBeenCalled();

    await expectAppError(
      service.evaluateJobMatch(CANDIDATE, { jobId: 'job-2' }, 'vi', {
        ...upload,
        originalname: 'cv.docx',
      }),
      ErrorCode.FILE_INVALID_TYPE,
    );
  });

  it('LLM lỗi thì giữ kết quả chấm theo luật; tắt LLM thì không hỏi cấu hình', async () => {
    const { service, jobs, aiSettings, multiLlm } = setup();
    jobs.findOne.mockResolvedValue(job);
    aiSettings.getActiveCredentials.mockResolvedValue([{ provider: 'GEMINI' }]);
    multiLlm.evaluateJobMatchWithFailover.mockResolvedValue(null);
    const result = await service.evaluateJobMatch(
      CANDIDATE,
      { jobId: 'job-1', rawText: CV_TEXT },
      'vi',
    );
    expect(result.mode).not.toBe('hybrid');

    aiSettings.getActiveCredentials.mockClear();
    await service.evaluateJobMatchSignals(
      extractSignalsFromRawText(CV_TEXT),
      {
        jobId: 'j',
        jobTitle: 't',
        description: '',
        requirements: '',
        requiredSkills: [],
        preferredSkills: [],
      },
      'vi',
      false,
    );
    expect(aiSettings.getActiveCredentials).not.toHaveBeenCalled();
  });
});
