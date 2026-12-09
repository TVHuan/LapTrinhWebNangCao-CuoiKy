import { ErrorCode, UserStatus } from '@ltwnc/shared';
import { AppException } from '../../common/exceptions/app.exception';
import type { User } from '../users/entities/user.entity';
import { PasswordResetService } from './password-reset.service';
import { hashRefreshToken } from './refresh-token.policy';

function setup(user: Partial<User> | null) {
  const tokens = {
    update: jest.fn(),
    insert: jest.fn<Promise<void>, [{ tokenHash: string; expiresAt: Date }]>(),
    findOne: jest.fn(),
  };
  const manager = { getRepository: () => tokens };
  const dataSource = {
    transaction: jest.fn((fn: (m: typeof manager) => unknown) => fn(manager)),
  };
  const users = {
    findByEmail: jest.fn().mockResolvedValue(user),
    findById: jest.fn().mockResolvedValue(user),
    setPassword: jest.fn(),
  };
  const passwords = { hash: jest.fn().mockResolvedValue('new-hash') };
  const refreshTokens = { revokeAllForUser: jest.fn() };
  const mail = { send: jest.fn<Promise<void>, [{ to: string; text: string }]>() };
  const i18n = { t: jest.fn((key: string) => key) };
  const service = new PasswordResetService(
    dataSource as never,
    users as never,
    passwords as never,
    refreshTokens as never,
    mail as never,
    i18n as never,
    { frontendUrl: 'http://localhost:3000' } as never,
  );
  return { service, tokens, users, refreshTokens, mail };
}

const anyDate: unknown = expect.any(Date);

const active = {
  id: 'u1',
  email: 'khoa@test.local',
  name: 'Khoa',
  preferredLocale: 'vi',
  status: UserStatus.ACTIVE,
} as const;

describe('PasswordResetService.request', () => {
  it('email không tồn tại: im lặng, không tạo token, không gửi mail', async () => {
    const { service, tokens, mail } = setup(null);
    await service.request({ email: 'none@test.local' });
    expect(tokens.insert).not.toHaveBeenCalled();
    expect(mail.send).not.toHaveBeenCalled();
  });

  it('user bị khoá: im lặng', async () => {
    const { service, mail } = setup({ ...active, status: UserStatus.LOCKED });
    await service.request({ email: active.email });
    expect(mail.send).not.toHaveBeenCalled();
  });

  it('vô hiệu link cũ, lưu hash (không lưu token gốc) và gửi link theo ngôn ngữ', async () => {
    const { service, tokens, mail } = setup(active);
    await service.request({ email: active.email });
    expect(tokens.update).toHaveBeenCalledWith(
      expect.objectContaining({ userId: 'u1' }),
      expect.objectContaining({ usedAt: anyDate }),
    );
    const inserted = tokens.insert.mock.calls[0]?.[0];
    if (!inserted) throw new Error('token chưa được lưu');
    expect(inserted.tokenHash).toHaveLength(64);
    const ttl = inserted.expiresAt.getTime() - Date.now();
    expect(ttl).toBeGreaterThan(29 * 60_000);
    expect(ttl).toBeLessThanOrEqual(30 * 60_000);
    const message = mail.send.mock.calls[0]?.[0];
    if (!message) throw new Error('chưa gửi mail');
    expect(message.to).toBe(active.email);
    const token = /token=([^\s&]+)/.exec(message.text)?.[1] ?? '';
    expect(message.text).toContain('http://localhost:3000/vi/reset-password?token=');
    expect(hashRefreshToken(decodeURIComponent(token))).toBe(inserted.tokenHash);
  });
});

describe('PasswordResetService.reset', () => {
  it('token sai/đã dùng/hết hạn: 400 AUTH_RESET_TOKEN_INVALID, không đổi mật khẩu', async () => {
    const { service, tokens, users } = setup(active);
    tokens.findOne.mockResolvedValue(null);
    const error = await service
      .reset({ token: 'x'.repeat(40), newPassword: 'NewPass123' })
      .catch((e: unknown) => e);
    expect((error as AppException).code).toBe(ErrorCode.AUTH_RESET_TOKEN_INVALID);
    expect(users.setPassword).not.toHaveBeenCalled();
  });

  it('thành công: đánh dấu đã dùng, đăng xuất mọi thiết bị rồi đặt mật khẩu', async () => {
    const { service, tokens, users, refreshTokens } = setup(active);
    tokens.findOne.mockResolvedValue({ id: 't1', userId: 'u1' });
    await service.reset({ token: 'x'.repeat(40), newPassword: 'NewPass123' });
    expect(tokens.update).toHaveBeenCalledWith({ id: 't1' }, { usedAt: anyDate });
    expect(refreshTokens.revokeAllForUser).toHaveBeenCalledWith('u1');
    expect(users.setPassword).toHaveBeenCalledWith('u1', 'new-hash');
  });
});
