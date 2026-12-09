import { Logger } from '@nestjs/common';
import type { CvReviewResult, JobMatchEvaluationResult } from '@ltwnc/shared';
import type { JobMatchContext } from '../engines/deterministic-ats.engine';
import { MultiLlmProvider, type ActiveLlmCredential } from './multi-llm.provider';

const GEMINI: ActiveLlmCredential = { provider: 'GEMINI', modelName: 'gemini-x', apiKey: 'g-key' };
const OPENAI: ActiveLlmCredential = { provider: 'OPENAI', modelName: 'gpt-x', apiKey: 'o-key' };
const CLAUDE: ActiveLlmCredential = { provider: 'CLAUDE', modelName: 'claude-x', apiKey: 'c-key' };

const CV_REVIEW = {
  semanticScore: 72,
  contentScore: 70,
  readabilityScore: 80,
  summary: 'CV rõ ràng, có dự án backend thực tế.',
  strengths: ['Có dự án NestJS'],
  weaknesses: [],
  suggestions: [
    {
      section: 'Kinh nghiệm',
      issue: 'Thiếu số liệu',
      recommendation: 'Thêm số liệu',
      priority: 'HIGH',
    },
  ],
  suggestedPositions: [{ positionId: 'pos-1', fitScore: 80, reason: 'Khớp kỹ năng backend' }],
};

const JOB_MATCH = {
  semanticScore: 65,
  summary: 'Phù hợp phần lớn yêu cầu backend.',
  strengths: ['NestJS'],
  gaps: ['Docker'],
  recommendations: ['Học thêm Docker'],
};

const baselineCv = { atsScore: 60, overallScore: 62 } as unknown as CvReviewResult;
const baselineJob = {
  ruleScore: 55,
  matchedSkills: ['NestJS'],
  missingSkills: ['Docker'],
} as unknown as JobMatchEvaluationResult;
const job: JobMatchContext = {
  jobId: 'job-1',
  jobTitle: 'Backend Intern',
  description: 'Xây dựng API',
  requirements: 'NestJS, Docker',
  requiredSkills: ['NestJS', 'Docker'],
  preferredSkills: [],
};

/** Response giả của fetch: status và JSON (hoặc thân không phải JSON). */
function reply(status: number, body: unknown): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: () =>
      body === undefined ? Promise.reject(new Error('not json')) : Promise.resolve(body),
  } as Response;
}
const geminiText = (text: string) => ({ candidates: [{ content: { parts: [{ text }] } }] });
const openAiText = (text: string) => ({ choices: [{ message: { content: text } }] });
const claudeText = (text: string) => ({
  content: [
    { type: 'thinking', text: '...' },
    { type: 'text', text },
  ],
});

type FetchArgs = [string, RequestInit];
const requestBody = (call: FetchArgs): Record<string, unknown> =>
  JSON.parse(typeof call[1].body === 'string' ? call[1].body : '{}') as Record<string, unknown>;

describe('MultiLlmProvider', () => {
  let fetchMock: jest.SpyInstance<Promise<Response>, FetchArgs>;
  const provider = new MultiLlmProvider();

  beforeEach(() => {
    fetchMock = jest.spyOn(global, 'fetch') as unknown as jest.SpyInstance<
      Promise<Response>,
      FetchArgs
    >;
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
  });
  afterEach(() => jest.restoreAllMocks());

  /** Lần gọi fetch thứ `index` (báo lỗi rõ nếu chưa gọi tới). */
  const call = (index: number): FetchArgs => {
    const args = fetchMock.mock.calls[index];
    if (!args) throw new Error(`fetch chưa được gọi lần ${index + 1}`);
    return args;
  };

  describe('testConnection: đúng định dạng request của từng nhà cung cấp', () => {
    it('Gemini: key trên URL, yêu cầu trả JSON', async () => {
      fetchMock.mockResolvedValue(reply(200, geminiText('{"status":"ok"}')));
      const result = await provider.testConnection(GEMINI);
      expect(result).toMatchObject({ provider: 'GEMINI', modelName: 'gemini-x', ok: true });
      expect(result.message).toMatch(/^Connected successfully/);
      const [url, init] = call(0);
      expect(url).toContain('/models/gemini-x:generateContent?key=g-key');
      expect(requestBody([url, init])).toMatchObject({
        generationConfig: { responseMimeType: 'application/json' },
      });
    });

    it('OpenAI: Bearer token, ép json_object', async () => {
      fetchMock.mockResolvedValue(reply(200, openAiText('{"status":"ok"}')));
      expect(await provider.testConnection(OPENAI)).toMatchObject({ ok: true });
      const [url, init] = call(0);
      expect(url).toBe('https://api.openai.com/v1/chat/completions');
      expect(init.headers).toMatchObject({ Authorization: 'Bearer o-key' });
      expect(requestBody([url, init])).toMatchObject({
        model: 'gpt-x',
        response_format: { type: 'json_object' },
      });
    });

    it('Claude: x-api-key, không gửi temperature, lấy khối text (bỏ khối thinking)', async () => {
      fetchMock.mockResolvedValue(reply(200, claudeText('{"status":"ok"}')));
      expect(await provider.testConnection(CLAUDE)).toMatchObject({ ok: true });
      const [url, init] = call(0);
      expect(url).toBe('https://api.anthropic.com/v1/messages');
      expect(init.headers).toMatchObject({ 'x-api-key': 'c-key' });
      const body = requestBody([url, init]);
      expect(body).toMatchObject({ model: 'claude-x', max_tokens: 8000 });
      expect(body).not.toHaveProperty('temperature');
    });

    it.each([
      ['Gemini', GEMINI],
      ['OpenAI', OPENAI],
      ['Claude', CLAUDE],
    ])('%s trả lỗi HTTP: lấy thông báo lỗi của nhà cung cấp', async (_name, cred) => {
      fetchMock.mockResolvedValue(reply(401, { error: { message: 'API key không hợp lệ' } }));
      expect(await provider.testConnection(cred)).toMatchObject({
        ok: false,
        message: 'API key không hợp lệ',
      });
    });

    it.each([
      ['Gemini', GEMINI, 'Empty Gemini response'],
      ['OpenAI', OPENAI, 'Empty OpenAI response'],
      ['Claude', CLAUDE, 'Empty Claude response'],
    ])('%s trả 200 nhưng rỗng thì coi là lỗi', async (_name, cred, message) => {
      fetchMock.mockResolvedValue(reply(200, {}));
      expect(await provider.testConnection(cred)).toMatchObject({ ok: false, message });
    });

    it('thân lỗi không phải JSON thì báo mã HTTP; lỗi mạng thì báo thông điệp lỗi', async () => {
      fetchMock.mockResolvedValueOnce(reply(503, undefined));
      expect(await provider.testConnection(OPENAI)).toMatchObject({
        ok: false,
        message: 'HTTP 503',
      });
      fetchMock.mockRejectedValueOnce(new Error('ECONNRESET'));
      expect(await provider.testConnection(GEMINI)).toMatchObject({
        ok: false,
        message: 'ECONNRESET',
      });
      fetchMock.mockRejectedValueOnce('lỗi lạ');
      expect(await provider.testConnection(CLAUDE)).toMatchObject({
        ok: false,
        message: 'Network error',
      });
    });
  });

  describe('reviewCvWithFailover', () => {
    const positions = [{ id: 'pos-1', slug: 'backend', nameVi: 'Backend', nameEn: 'Backend' }];

    it('không có nhà cung cấp nào thì trả null, không gọi mạng', async () => {
      expect(await provider.reviewCvWithFailover([], 'cv', baselineCv, positions, 'vi')).toBeNull();
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('nhà cung cấp đầu lỗi thì chuyển sang nhà cung cấp kế tiếp; bỏ khung ```json', async () => {
      fetchMock
        .mockResolvedValueOnce(reply(429, { error: { message: 'quota' } }))
        .mockResolvedValueOnce(
          reply(200, openAiText('```json\n' + JSON.stringify(CV_REVIEW) + '\n```')),
        );
      const result = await provider.reviewCvWithFailover(
        [GEMINI, OPENAI],
        'CV NestJS',
        baselineCv,
        positions,
        'vi',
      );
      expect(result).toEqual({ output: CV_REVIEW, provider: 'OPENAI', modelName: 'gpt-x' });
      expect(fetchMock).toHaveBeenCalledTimes(2);
      const prompt = JSON.stringify(requestBody(call(1)));
      expect(prompt).toContain('Tiếng Việt');
      expect(prompt).toContain('pos-1');
    });

    it('bỏ qua kết quả không phải JSON hoặc sai schema; tất cả hỏng thì trả null', async () => {
      fetchMock
        .mockResolvedValueOnce(reply(200, geminiText('xin chào, đây không phải JSON')))
        .mockResolvedValueOnce(reply(200, openAiText(JSON.stringify({ semanticScore: 500 }))))
        .mockResolvedValueOnce(reply(200, claudeText(JSON.stringify(CV_REVIEW))));
      const result = await provider.reviewCvWithFailover(
        [GEMINI, OPENAI, CLAUDE],
        'CV',
        baselineCv,
        positions,
        'en',
      );
      expect(result).toMatchObject({ provider: 'CLAUDE' });
      expect(JSON.stringify(requestBody(call(0)))).toContain('English');

      fetchMock.mockReset();
      fetchMock.mockResolvedValue(reply(200, geminiText('{"sai":"schema"}')));
      expect(
        await provider.reviewCvWithFailover([GEMINI], 'CV', baselineCv, positions, 'vi'),
      ).toBeNull();
    });
  });

  describe('evaluateJobMatchWithFailover', () => {
    it('không có nhà cung cấp thì trả null', async () => {
      expect(
        await provider.evaluateJobMatchWithFailover([], 'cv', job, baselineJob, 'vi'),
      ).toBeNull();
    });

    it('đưa baseline và mô tả việc vào prompt, chuyển nhà cung cấp khi lỗi', async () => {
      fetchMock
        .mockRejectedValueOnce(new Error('timeout'))
        .mockResolvedValueOnce(reply(200, claudeText(JSON.stringify(JOB_MATCH))));
      const result = await provider.evaluateJobMatchWithFailover(
        [OPENAI, CLAUDE],
        'CV NestJS',
        job,
        baselineJob,
        'en',
      );
      expect(result).toEqual({ output: JOB_MATCH, provider: 'CLAUDE', modelName: 'claude-x' });
      const prompt = JSON.stringify(requestBody(call(1)));
      expect(prompt).toContain('ruleScore=55');
      expect(prompt).toContain('Backend Intern');
      expect(prompt).toContain('Preferred Skills: None');
    });

    it('tất cả trả JSON hỏng hoặc sai schema thì trả null', async () => {
      fetchMock
        .mockResolvedValueOnce(reply(200, geminiText('{khong hop le')))
        .mockResolvedValueOnce(reply(200, openAiText(JSON.stringify({ semanticScore: 10 }))));
      expect(
        await provider.evaluateJobMatchWithFailover(
          [GEMINI, OPENAI],
          'cv',
          { ...job, requiredSkills: [] },
          baselineJob,
          'vi',
        ),
      ).toBeNull();
    });
  });
});
