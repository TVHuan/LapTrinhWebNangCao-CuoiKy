import { ErrorCode } from '@ltwnc/shared';
import type { Repository } from 'typeorm';
import { AppException } from '../../common/exceptions/app.exception';
import { AiSettingsService } from './ai-settings.service';
import { decryptSecret, encryptSecret } from './crypto/secret-cipher';
import { AiProviderSetting } from './entities/ai-provider-setting.entity';
import type { MultiLlmProvider } from './providers/multi-llm.provider';

const SECRET = 'jwt-secret-dung-cho-test-0123456789';

type Row = AiProviderSetting;

/** Repository giả giữ dữ liệu trong bộ nhớ, đủ cho các hàm AiSettingsService dùng. */
function memoryRepo(initial: Partial<Row>[] = []) {
  let rows: Row[] = initial.map((r) => ({ updatedAt: new Date('2026-12-01'), ...r }) as Row);
  let seq = rows.length;
  const sortRows = (list: Row[]) =>
    [...list].sort((a, b) => a.priority - b.priority || a.provider.localeCompare(b.provider));
  const repo = {
    find: jest.fn((opts?: { where?: { isEnabled?: boolean } }) =>
      Promise.resolve(
        sortRows(
          opts?.where?.isEnabled === undefined
            ? rows
            : rows.filter((r) => r.isEnabled === opts.where?.isEnabled),
        ),
      ),
    ),
    findOneBy: jest.fn(({ provider }: { provider: string }) =>
      Promise.resolve(rows.find((r) => r.provider === provider) ?? null),
    ),
    create: jest.fn((data: Partial<Row>) => data as Row),
    save: jest.fn((row: Row) => {
      if (!row.id) {
        seq += 1;
        row.id = `id-${seq}`;
        row.updatedAt = new Date('2026-12-02');
        rows.push(row);
      } else {
        rows = rows.map((r) => (r.id === row.id ? row : r));
      }
      return Promise.resolve(row);
    }),
  };
  return { repo, rows: () => rows };
}

function makeService(
  initial: Partial<Row>[] = [],
  ai: { geminiApiKey?: string | null; geminiModel?: string } = {},
) {
  const store = memoryRepo(initial);
  const multiLlm = { testConnection: jest.fn() };
  const service = new AiSettingsService(
    store.repo as unknown as Repository<AiProviderSetting>,
    multiLlm as unknown as MultiLlmProvider,
    { accessSecret: SECRET } as never,
    {
      geminiApiKey: ai.geminiApiKey ?? null,
      geminiModel: ai.geminiModel ?? 'gemini-test',
    } as never,
  );
  return { service, store, multiLlm };
}

function rowOf(store: ReturnType<typeof memoryRepo>, provider: string): Row {
  const row = store.rows().find((r) => r.provider === provider);
  if (!row) throw new Error(`Không có bản ghi ${provider}`);
  return row;
}

function decryptedKey(row: Row, secret: string): string | null {
  return row.apiKeyEncrypted ? decryptSecret(row.apiKeyEncrypted, secret) : null;
}

const expectAppError = async (promise: Promise<unknown>, code: ErrorCode) => {
  const error = await promise.catch((e: unknown) => e);
  expect(error).toBeInstanceOf(AppException);
  expect((error as AppException).code).toBe(code);
};

describe('AiSettingsService', () => {
  it('lần đầu tự tạo 3 nhà cung cấp (tắt, chưa có key) theo thứ tự ưu tiên', async () => {
    const { service, store } = makeService();
    const list = await service.listAdmin();
    expect(list.map((p) => [p.provider, p.priority, p.isEnabled, p.hasApiKey])).toEqual([
      ['GEMINI', 1, false, false],
      ['OPENAI', 2, false, false],
      ['CLAUDE', 3, false, false],
    ]);
    expect(store.repo.save).toHaveBeenCalledTimes(3);

    await service.listAdmin();
    expect(store.repo.save).toHaveBeenCalledTimes(3);
  });

  it('lưu API key dạng mã hoá + bản che, không bao giờ trả key gốc ra ngoài', async () => {
    const { service, store } = makeService();
    const item = await service.updateProvider('openai', {
      modelName: 'gpt-4o-mini',
      isEnabled: true,
      priority: 1,
      apiKey: '  sk-openai-1234567890  ',
    });
    expect(item).toMatchObject({
      provider: 'OPENAI',
      isEnabled: true,
      priority: 1,
      hasApiKey: true,
      apiKeyMasked: 'sk-o...7890',
    });
    expect(JSON.stringify(item)).not.toContain('sk-openai-1234567890');
    const row = rowOf(store, 'OPENAI');
    expect(row.apiKeyEncrypted).not.toContain('sk-openai');
    expect(decryptedKey(row, SECRET)).toBe('sk-openai-1234567890');
  });

  it('giữ key cũ khi không gửi key mới; xoá key thì tự tắt nhà cung cấp', async () => {
    const { service, store } = makeService();
    await service.updateProvider('GEMINI', {
      modelName: 'gemini-2.5-flash',
      isEnabled: true,
      priority: 1,
      apiKey: 'AIza-old-key-123456',
    });
    const kept = await service.updateProvider('GEMINI', {
      modelName: 'gemini-2.5-pro',
      isEnabled: true,
      priority: 2,
      apiKey: '   ',
    });
    expect(kept).toMatchObject({ modelName: 'gemini-2.5-pro', priority: 2, hasApiKey: true });

    const cleared = await service.updateProvider('GEMINI', {
      modelName: 'gemini-2.5-pro',
      isEnabled: true,
      priority: 2,
      clearApiKey: true,
    });
    expect(cleared).toMatchObject({ hasApiKey: false, apiKeyMasked: null, isEnabled: false });
    expect(rowOf(store, 'GEMINI').apiKeyEncrypted).toBeNull();
  });

  it('báo lỗi 400 khi tên nhà cung cấp không hợp lệ', async () => {
    const { service } = makeService();
    await expectAppError(
      service.updateProvider('grok', { modelName: 'x', isEnabled: true, priority: 1 }),
      ErrorCode.BAD_REQUEST,
    );
    await expectAppError(service.testProvider('khong-ton-tai'), ErrorCode.BAD_REQUEST);
  });

  it('báo 404 khi bản ghi biến mất giữa chừng', async () => {
    const { service, store } = makeService();
    await service.listAdmin();
    store.repo.findOneBy.mockResolvedValueOnce(null);
    await expectAppError(
      service.updateProvider('CLAUDE', { modelName: 'x', isEnabled: false, priority: 3 }),
      ErrorCode.NOT_FOUND,
    );
    store.repo.findOneBy.mockResolvedValueOnce(null);
    await expectAppError(service.testProvider('CLAUDE'), ErrorCode.NOT_FOUND);
  });

  it('thử kết nối: chưa có key thì báo ngay, không gọi ra ngoài', async () => {
    const { service, multiLlm } = makeService();
    const result = await service.testProvider('claude');
    expect(result).toMatchObject({ provider: 'CLAUDE', ok: false, latencyMs: 0 });
    expect(multiLlm.testConnection).not.toHaveBeenCalled();
  });

  it('thử kết nối bằng key đã lưu (giải mã) hoặc key Gemini trong biến môi trường', async () => {
    const { service, multiLlm } = makeService([], { geminiApiKey: 'AIza-env-key' });
    multiLlm.testConnection.mockResolvedValue({ ok: true });

    await service.testProvider('GEMINI');
    expect(multiLlm.testConnection).toHaveBeenLastCalledWith({
      provider: 'GEMINI',
      modelName: 'gemini-2.5-flash',
      apiKey: 'AIza-env-key',
    });

    await service.updateProvider('OPENAI', {
      modelName: 'gpt-4o-mini',
      isEnabled: true,
      priority: 2,
      apiKey: 'sk-saved-key-000',
    });
    await service.testProvider('OPENAI');
    expect(multiLlm.testConnection).toHaveBeenLastCalledWith({
      provider: 'OPENAI',
      modelName: 'gpt-4o-mini',
      apiKey: 'sk-saved-key-000',
    });
  });

  it('chuỗi failover: chỉ nhà cung cấp đang bật, có key giải mã được, theo ưu tiên', async () => {
    const { service } = makeService([
      {
        id: 'a',
        provider: 'CLAUDE',
        modelName: 'claude-x',
        isEnabled: true,
        priority: 1,
        apiKeyEncrypted: encryptSecret('claude-key', SECRET),
      },
      {
        id: 'b',
        provider: 'OPENAI',
        modelName: 'gpt-x',
        isEnabled: true,
        priority: 2,
        apiKeyEncrypted: encryptSecret('openai-key', 'khoa-cu-da-doi'),
      },
      {
        id: 'c',
        provider: 'GEMINI',
        modelName: 'gemini-x',
        isEnabled: true,
        priority: 3,
        apiKeyEncrypted: null,
      },
    ] as Partial<Row>[]);
    expect(await service.getActiveCredentials()).toEqual([
      { provider: 'CLAUDE', modelName: 'claude-x', apiKey: 'claude-key' },
    ]);
  });

  it('không có nhà cung cấp nào dùng được thì lấy Gemini từ biến môi trường, không có thì rỗng', async () => {
    const withEnv = makeService([], { geminiApiKey: 'AIza-env', geminiModel: 'gemini-env' });
    expect(await withEnv.service.getActiveCredentials()).toEqual([
      { provider: 'GEMINI', modelName: 'gemini-env', apiKey: 'AIza-env' },
    ]);
    const without = makeService();
    expect(await without.service.getActiveCredentials()).toEqual([]);
  });

  it('dùng JWT_ACCESS_SECRET hoặc khoá dự phòng khi không có cấu hình JWT', async () => {
    const store = memoryRepo();
    const service = new AiSettingsService(
      store.repo as unknown as Repository<AiProviderSetting>,
      { testConnection: jest.fn() } as unknown as MultiLlmProvider,
    );
    await service.updateProvider('GEMINI', {
      modelName: 'gemini-2.5-flash',
      isEnabled: true,
      priority: 1,
      apiKey: 'AIza-no-config',
    });
    const secret =
      process.env.JWT_ACCESS_SECRET ?? 'internpath-local-fallback-encryption-key-32chars';
    expect(decryptedKey(rowOf(store, 'GEMINI'), secret)).toBe('AIza-no-config');
  });
});
