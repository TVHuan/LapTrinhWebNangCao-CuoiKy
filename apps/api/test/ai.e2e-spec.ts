import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getDataSourceToken } from '@nestjs/typeorm';
import type {
  AiConnectionTestResult,
  AiProviderSettingItem,
  ApiError,
  AuthResponse,
  CvReviewResult,
} from '@ltwnc/shared';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { adminSession, type AdminSession } from './utils/admin-session';

/*
 * Không gọi LLM thật: chặn fetch của Node. supertest đi qua http nên không bị ảnh hưởng.
 * Chỉ OpenAI trả lời được (theo `openAiReply`), mọi nhà cung cấp khác trả 500.
 */
const OPENAI_KEY = 'sk-e2e-khong-phai-key-that-1234';
const CV_TEXT =
  'Sinh viên CNTT, thực tập backend NestJS 6 tháng: xây dựng REST API, tối ưu truy vấn PostgreSQL giảm 40% thời gian phản hồi, viết test Jest. Kỹ năng: NestJS, PostgreSQL, Docker. Email: an@test.local';
const LLM_REVIEW = {
  semanticScore: 80,
  contentScore: 78,
  readabilityScore: 82,
  summary: 'CV có kinh nghiệm backend thực tế và số liệu rõ ràng.',
  strengths: ['Có số liệu tối ưu truy vấn cụ thể'],
  weaknesses: [],
  suggestions: [],
  suggestedPositions: [{ positionId: 'id-khong-ton-tai', fitScore: 99, reason: 'LLM tự bịa ra' }],
};

interface SettingRow {
  provider: string;
  model_name: string;
  is_enabled: boolean;
  priority: number;
  api_key_encrypted: string | null;
  api_key_masked: string | null;
}

describe('AI: cấu hình nhà cung cấp và chấm CV (e2e)', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;
  let admin: AdminSession;
  let candidate: AuthResponse;
  let snapshot: SettingRow[] = [];
  let openAiReply: () => Response = () => jsonResponse(500, {});
  let fetchMock: jest.SpyInstance;
  const runId = Date.now();

  function jsonResponse(status: number, body: unknown): Response {
    return {
      ok: status < 300,
      status,
      json: () => Promise.resolve(body),
    } as Response;
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication({ logger: false });
    configureApp(app);
    await app.init();
    dataSource = app.get<DataSource>(getDataSourceToken());
    admin = await adminSession(app, dataSource);

    fetchMock = jest.spyOn(global, 'fetch').mockImplementation((input) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      return Promise.resolve(
        url.startsWith('https://api.openai.com/') ? openAiReply() : jsonResponse(500, {}),
      );
    });

    // Lần GET đầu tạo đủ 3 dòng cấu hình; chụp lại để trả nguyên trạng sau test.
    await http().get('/api/v1/admin/ai-settings').set(asAdmin()).expect(200);
    snapshot = await dataSource.query<SettingRow[]>(
      `SELECT provider, model_name, is_enabled, priority, api_key_encrypted, api_key_masked
       FROM ai_provider_settings`,
    );

    const res = await http()
      .post('/api/v1/auth/register/candidate')
      .send({ email: `e2e-ai-${runId}@test.local`, password: 'abc12345', name: 'Ứng viên AI' })
      .expect(201);
    candidate = (res.body as { data: AuthResponse }).data;
  });

  afterAll(async () => {
    for (const row of snapshot) {
      await dataSource.query(
        `UPDATE ai_provider_settings SET model_name = $2, is_enabled = $3, priority = $4,
           api_key_encrypted = $5, api_key_masked = $6 WHERE provider = $1`,
        [
          row.provider,
          row.model_name,
          row.is_enabled,
          row.priority,
          row.api_key_encrypted,
          row.api_key_masked,
        ],
      );
    }
    fetchMock.mockRestore();
    await dataSource.query(`DELETE FROM users WHERE email LIKE 'e2e-ai-${runId}%'`);
    await admin.cleanup();
    await app.close();
  });

  const http = () => request(app.getHttpServer());
  const asAdmin = () => ({ Authorization: `Bearer ${admin.token}` });
  const asCandidate = () => ({ Authorization: `Bearer ${candidate.accessToken}` });

  describe('Admin cấu hình nhà cung cấp', () => {
    it('chỉ admin xem được: chưa đăng nhập 401, ứng viên 403', async () => {
      await http().get('/api/v1/admin/ai-settings').expect(401);
      const res = await http().get('/api/v1/admin/ai-settings').set(asCandidate()).expect(403);
      expect((res.body as ApiError).code).toBe('FORBIDDEN');
    });

    it('lưu API key: chỉ trả bản che, DB lưu bản mã hoá, không bao giờ trả key gốc', async () => {
      const res = await http()
        .patch('/api/v1/admin/ai-settings/OPENAI')
        .set(asAdmin())
        .send({ modelName: 'gpt-e2e', isEnabled: true, priority: 1, apiKey: OPENAI_KEY })
        .expect(200);
      const item = (res.body as { data: AiProviderSettingItem }).data;
      expect(item).toMatchObject({
        provider: 'OPENAI',
        modelName: 'gpt-e2e',
        hasApiKey: true,
        apiKeyMasked: 'sk-e...1234',
      });
      expect(JSON.stringify(res.body)).not.toContain(OPENAI_KEY);

      const list = await http().get('/api/v1/admin/ai-settings').set(asAdmin()).expect(200);
      expect(JSON.stringify(list.body)).not.toContain(OPENAI_KEY);
      expect((list.body as { data: AiProviderSettingItem[] }).data).toHaveLength(3);

      const rows = await dataSource.query<SettingRow[]>(
        `SELECT api_key_encrypted FROM ai_provider_settings WHERE provider = 'OPENAI'`,
      );
      expect(rows[0]?.api_key_encrypted).toBeTruthy();
      expect(rows[0]?.api_key_encrypted).not.toContain(OPENAI_KEY);
    });

    it('nhà cung cấp lạ hoặc dữ liệu sai thì 400', async () => {
      await http()
        .patch('/api/v1/admin/ai-settings/MISTRAL')
        .set(asAdmin())
        .send({ modelName: 'x-model', isEnabled: true, priority: 1 })
        .expect(400);
      await http()
        .patch('/api/v1/admin/ai-settings/OPENAI')
        .set(asAdmin())
        .send({ modelName: 'x', isEnabled: true, priority: 99 })
        .expect(400);
    });

    it('kiểm tra kết nối dùng key đã lưu, báo lỗi của nhà cung cấp khi thất bại', async () => {
      openAiReply = () =>
        jsonResponse(200, { choices: [{ message: { content: '{"status":"ok"}' } }] });
      const ok = await http()
        .post('/api/v1/admin/ai-settings/OPENAI/test')
        .set(asAdmin())
        .expect(201);
      expect((ok.body as { data: AiConnectionTestResult }).data).toMatchObject({
        provider: 'OPENAI',
        ok: true,
      });
      const lastCall = fetchMock.mock.calls.at(-1) as [string, RequestInit] | undefined;
      expect(lastCall?.[1].headers).toMatchObject({ Authorization: `Bearer ${OPENAI_KEY}` });

      openAiReply = () => jsonResponse(401, { error: { message: 'Incorrect API key' } });
      const fail = await http()
        .post('/api/v1/admin/ai-settings/OPENAI/test')
        .set(asAdmin())
        .expect(201);
      expect((fail.body as { data: AiConnectionTestResult }).data).toMatchObject({
        ok: false,
        message: 'Incorrect API key',
      });
    });
  });

  describe('Ứng viên chấm CV', () => {
    it('chỉ ứng viên dùng được; thiếu nguồn CV thì 400', async () => {
      await http().post('/api/v1/ai/evaluate-cv').send({ rawText: CV_TEXT }).expect(401);
      await http()
        .post('/api/v1/ai/evaluate-cv')
        .set(asAdmin())
        .send({ rawText: CV_TEXT })
        .expect(403);
      await http().post('/api/v1/ai/evaluate-cv').set(asCandidate()).send({}).expect(400);
    });

    it('LLM trả lời hợp lệ: kết quả lai, bỏ vị trí LLM tự bịa', async () => {
      openAiReply = () =>
        jsonResponse(200, { choices: [{ message: { content: JSON.stringify(LLM_REVIEW) } }] });
      const res = await http()
        .post('/api/v1/ai/evaluate-cv')
        .set(asCandidate())
        .send({ rawText: CV_TEXT })
        .expect(201);
      const result = (res.body as { data: CvReviewResult }).data;
      expect(result.mode).toBe('hybrid');
      expect(result.model).toBe('OPENAI:gpt-e2e');
      expect(result.summary).toBe(LLM_REVIEW.summary);
      expect(result.suggestedPositions.map((p) => p.positionId)).not.toContain('id-khong-ton-tai');
    });

    it('mọi LLM lỗi: vẫn trả kết quả chấm nội bộ, không báo lỗi cho người dùng', async () => {
      openAiReply = () => jsonResponse(503, {});
      const res = await http()
        .post('/api/v1/ai/evaluate-cv')
        .set(asCandidate())
        .send({ rawText: CV_TEXT })
        .expect(201);
      const result = (res.body as { data: CvReviewResult }).data;
      expect(result.mode).not.toBe('hybrid');
      expect(result.overallScore).toBeGreaterThan(0);
    });

    it('CV hoặc tin không thuộc về/không tồn tại thì 404 (kiểm tin trước khi đọc file)', async () => {
      const missing = '00000000-0000-4000-8000-000000000000';
      await http()
        .post('/api/v1/ai/evaluate-cv')
        .set(asCandidate())
        .send({ cvDocumentId: missing })
        .expect(404);
      await http()
        .post('/api/v1/ai/evaluate-job-match')
        .set(asCandidate())
        .send({ jobId: missing, rawText: CV_TEXT })
        .expect(404);
      await http()
        .post('/api/v1/ai/evaluate-job-match-upload')
        .set(asCandidate())
        .field('jobId', missing)
        .attach('file', Buffer.from('khong phai pdf'), {
          filename: 'cv.txt',
          contentType: 'text/plain',
        })
        .expect(404);
    });
  });
});
