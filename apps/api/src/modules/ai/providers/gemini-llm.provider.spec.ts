import { Logger } from '@nestjs/common';
import type { CvReviewResult, JobMatchEvaluationResult } from '@ltwnc/shared';
import type { JobMatchContext } from '../engines/deterministic-ats.engine';
import { GeminiLlmProvider } from './gemini-llm.provider';

const CV_REVIEW = {
  semanticScore: 70,
  contentScore: 68,
  readabilityScore: 75,
  summary: 'CV có dự án backend rõ ràng.',
  strengths: ['Có dự án NestJS'],
  weaknesses: [],
  suggestions: [],
  suggestedPositions: [],
};
const JOB_MATCH = {
  semanticScore: 60,
  summary: 'Phù hợp phần lớn yêu cầu.',
  strengths: ['NestJS'],
  gaps: [],
  recommendations: [],
};
const baselineCv = { atsScore: 60, overallScore: 60 } as unknown as CvReviewResult;
const baselineJob = {
  ruleScore: 50,
  matchedSkills: ['NestJS'],
  missingSkills: [],
} as unknown as JobMatchEvaluationResult;
const job: JobMatchContext = {
  jobId: 'j1',
  jobTitle: 'Backend Intern',
  description: 'API',
  requirements: 'NestJS',
  requiredSkills: [],
  preferredSkills: ['Docker'],
};

function reply(status: number, body: unknown): Response {
  return { ok: status < 300, status, json: () => Promise.resolve(body) } as Response;
}
const text = (t: string) => ({ candidates: [{ content: { parts: [{ text: t }] } }] });

type FetchArgs = [string, RequestInit];
const bodyOf = (init?: RequestInit): string => (typeof init?.body === 'string' ? init.body : '');

describe('GeminiLlmProvider (dùng cho script benchmark AI)', () => {
  let fetchMock: jest.SpyInstance<Promise<Response>, FetchArgs>;
  const enabled = new GeminiLlmProvider({
    geminiApiKey: 'g-key',
    geminiModel: 'gemini-x',
  });

  beforeEach(() => {
    fetchMock = jest.spyOn(global, 'fetch') as unknown as jest.SpyInstance<
      Promise<Response>,
      FetchArgs
    >;
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
  });
  afterEach(() => jest.restoreAllMocks());

  it('không có key thì tắt và trả null, không gọi mạng', async () => {
    const saved = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;
    const disabled = new GeminiLlmProvider();
    expect(disabled.isEnabled()).toBe(false);
    expect(disabled.model).toBe(process.env.GEMINI_MODEL?.trim() ?? 'gemini-2.5-flash');
    expect(await disabled.reviewCv('cv', baselineCv, [], 'vi')).toBeNull();
    expect(await disabled.evaluateJobMatch('cv', job, baselineJob, 'vi')).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
    if (saved !== undefined) process.env.GEMINI_API_KEY = saved;
  });

  it('chấm CV: gọi đúng model, bỏ khung ```json và trả kết quả đã kiểm schema', async () => {
    fetchMock.mockResolvedValue(
      reply(200, text('```json\n' + JSON.stringify(CV_REVIEW) + '\n```')),
    );
    const result = await enabled.reviewCv(
      'CV NestJS',
      baselineCv,
      [{ id: 'p1', slug: 'be', nameVi: 'Backend', nameEn: 'Backend' }],
      'vi',
    );
    expect(result).toEqual(CV_REVIEW);
    const args = fetchMock.mock.calls[0];
    expect(args?.[0]).toContain('/models/gemini-x:generateContent?key=g-key');
    expect(bodyOf(args?.[1])).toContain('Tiếng Việt');
  });

  it('chấm độ phù hợp với tin tuyển dụng (tiếng Anh)', async () => {
    fetchMock.mockResolvedValue(reply(200, text(JSON.stringify(JOB_MATCH))));
    expect(await enabled.evaluateJobMatch('CV', job, baselineJob, 'en')).toEqual(JOB_MATCH);
    const body = bodyOf(fetchMock.mock.calls[0]?.[1]);
    expect(body).toContain('English');
    expect(body).toContain('Required Skills: Not specified');
  });

  it('lỗi HTTP, phản hồi rỗng, JSON hỏng hoặc sai schema đều trả null (dùng ATS nội bộ)', async () => {
    fetchMock.mockResolvedValueOnce(reply(500, {}));
    expect(await enabled.reviewCv('cv', baselineCv, [], 'en')).toBeNull();

    fetchMock.mockResolvedValueOnce(reply(200, {}));
    expect(await enabled.reviewCv('cv', baselineCv, [], 'en')).toBeNull();

    fetchMock.mockResolvedValueOnce(reply(200, text('{hỏng')));
    expect(await enabled.reviewCv('cv', baselineCv, [], 'en')).toBeNull();

    fetchMock.mockResolvedValueOnce(reply(200, text('{"semanticScore": 10}')));
    expect(await enabled.reviewCv('cv', baselineCv, [], 'en')).toBeNull();

    fetchMock.mockResolvedValueOnce(reply(200, text('{"semanticScore": 10}')));
    expect(await enabled.evaluateJobMatch('cv', job, baselineJob, 'vi')).toBeNull();

    fetchMock.mockRejectedValueOnce('mất mạng');
    expect(await enabled.evaluateJobMatch('cv', job, baselineJob, 'vi')).toBeNull();
  });
});
