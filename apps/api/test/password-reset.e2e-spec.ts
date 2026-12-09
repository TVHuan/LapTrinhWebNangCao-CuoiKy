import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getDataSourceToken } from '@nestjs/typeorm';
import { ErrorCode, type AuthResponse } from '@ltwnc/shared';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { MailService, type MailMessage } from '../src/infrastructure/mail/mail.service';

/** Ghi lại email thay vì gửi SMTP; lấy token từ link trong email như người dùng thật. */
const sent: MailMessage[] = [];
const fakeMail = { send: (message: MailMessage) => void sent.push(message) };

describe('Quên mật khẩu (e2e)', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;
  const runId = Date.now();
  let counter = 0;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(MailService)
      .useValue(fakeMail)
      .compile();
    app = moduleRef.createNestApplication({ logger: false });
    configureApp(app);
    await app.init();
    dataSource = app.get<DataSource>(getDataSourceToken());
  });

  beforeEach(() => {
    sent.length = 0;
  });

  afterAll(async () => {
    await dataSource.query(`DELETE FROM users WHERE email LIKE 'e2e-reset-${runId}%'`);
    await app.close();
  });

  const http = () => request(app.getHttpServer());
  const nextEmail = () => `e2e-reset-${runId}-${(counter += 1)}@test.local`;

  async function register(
    locale: 'vi' | 'en' = 'vi',
  ): Promise<{ email: string; session: AuthResponse }> {
    const email = nextEmail();
    const res = await http()
      .post('/api/v1/auth/register/candidate')
      .send({ email, password: 'matkhau123', name: 'Lê <Hoa>' })
      .expect(201);
    const session = (res.body as { data: AuthResponse }).data;
    await http()
      .patch('/api/v1/auth/me')
      .set({ Authorization: `Bearer ${session.accessToken}` })
      .send({ preferredLocale: locale })
      .expect(200);
    return { email, session };
  }

  async function requestReset(email: string): Promise<string> {
    await http().post('/api/v1/auth/forgot-password').send({ email }).expect(204);
    const mail = sent.at(-1);
    if (!mail) throw new Error('Không có email đặt lại mật khẩu');
    const match = /reset-password\?token=([^\s"&]+)/.exec(mail.text);
    if (!match?.[1]) throw new Error('Email không chứa link đặt lại mật khẩu');
    return decodeURIComponent(match[1]);
  }

  const resetError = (body: unknown) => (body as { code: string }).code;

  it('luồng đầy đủ: email có link → đặt mật khẩu mới → đăng nhập bằng mật khẩu mới', async () => {
    const { email } = await register('vi');
    const token = await requestReset(email);

    const mail = sent[0];
    expect(mail?.to).toBe(email);
    expect(mail?.text).toContain('/vi/reset-password?token=');
    // Tên người dùng được thoát HTML trong bản HTML của email.
    expect(mail?.html).toContain('Lê &lt;Hoa&gt;');

    await http()
      .post('/api/v1/auth/reset-password')
      .send({ token, newPassword: 'matkhaumoi456' })
      .expect(204);

    await http().post('/api/v1/auth/login').send({ email, password: 'matkhaumoi456' }).expect(200);
    await http().post('/api/v1/auth/login').send({ email, password: 'matkhau123' }).expect(401);
  });

  it('đặt lại mật khẩu đăng xuất mọi thiết bị (refresh token cũ bị thu hồi)', async () => {
    const { email, session } = await register('en');
    const token = await requestReset(email);
    expect(sent[0]?.text).toContain('/en/reset-password?token=');

    await http()
      .post('/api/v1/auth/reset-password')
      .send({ token, newPassword: 'newpass789' })
      .expect(204);
    await http()
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: session.refreshToken })
      .expect(401);
  });

  it('link chỉ dùng được một lần', async () => {
    const { email } = await register();
    const token = await requestReset(email);
    await http()
      .post('/api/v1/auth/reset-password')
      .send({ token, newPassword: 'lanmot1234' })
      .expect(204);
    const again = await http()
      .post('/api/v1/auth/reset-password')
      .send({ token, newPassword: 'lanhai1234' })
      .expect(400);
    expect(resetError(again.body)).toBe(ErrorCode.AUTH_RESET_TOKEN_INVALID);
  });

  it('yêu cầu link mới làm link cũ hết hiệu lực', async () => {
    const { email } = await register();
    const oldToken = await requestReset(email);
    const newToken = await requestReset(email);
    expect(newToken).not.toBe(oldToken);

    const old = await http()
      .post('/api/v1/auth/reset-password')
      .send({ token: oldToken, newPassword: 'cu12345678' })
      .expect(400);
    expect(resetError(old.body)).toBe(ErrorCode.AUTH_RESET_TOKEN_INVALID);
    await http()
      .post('/api/v1/auth/reset-password')
      .send({ token: newToken, newPassword: 'moi12345678' })
      .expect(204);
  });

  it('link hết hạn thì không dùng được', async () => {
    const { email } = await register();
    const token = await requestReset(email);
    await dataSource.query(
      `UPDATE password_reset_tokens SET expires_at = now() - interval '1 minute'
       WHERE user_id = (SELECT id FROM users WHERE email = $1)`,
      [email],
    );
    const res = await http()
      .post('/api/v1/auth/reset-password')
      .send({ token, newPassword: 'hethan12345' })
      .expect(400);
    expect(resetError(res.body)).toBe(ErrorCode.AUTH_RESET_TOKEN_INVALID);
  });

  it('không lộ email có tồn tại hay không; tài khoản bị khoá không nhận email', async () => {
    await http()
      .post('/api/v1/auth/forgot-password')
      .send({ email: `khong-ton-tai-${runId}@test.local` })
      .expect(204);
    expect(sent).toHaveLength(0);

    const { email } = await register();
    await dataSource.query(`UPDATE users SET status = 'LOCKED' WHERE email = $1`, [email]);
    await http().post('/api/v1/auth/forgot-password').send({ email }).expect(204);
    expect(sent).toHaveLength(0);
  });

  it('tài khoản bị khoá sau khi đã nhận link thì link không dùng được', async () => {
    const { email } = await register();
    const token = await requestReset(email);
    await dataSource.query(`UPDATE users SET status = 'LOCKED' WHERE email = $1`, [email]);
    const res = await http()
      .post('/api/v1/auth/reset-password')
      .send({ token, newPassword: 'bikhoa12345' })
      .expect(400);
    expect(resetError(res.body)).toBe(ErrorCode.AUTH_RESET_TOKEN_INVALID);
  });

  it('kiểm tra dữ liệu: token sai định dạng, mật khẩu yếu, email sai', async () => {
    await http()
      .post('/api/v1/auth/reset-password')
      .send({ token: 'ngan', newPassword: 'matkhau123' })
      .expect(400);
    await http()
      .post('/api/v1/auth/reset-password')
      .send({ token: 'x'.repeat(40), newPassword: '1' })
      .expect(400);
    const wrong = await http()
      .post('/api/v1/auth/reset-password')
      .send({ token: 'x'.repeat(40), newPassword: 'matkhau123' })
      .expect(400);
    expect(resetError(wrong.body)).toBe(ErrorCode.AUTH_RESET_TOKEN_INVALID);
    await http()
      .post('/api/v1/auth/forgot-password')
      .send({ email: 'khong-phai-email' })
      .expect(400);
  });

  it('gửi email lỗi vẫn trả 204 (không lộ lỗi hạ tầng)', async () => {
    const { email } = await register();
    const original = fakeMail.send;
    fakeMail.send = () => {
      throw new Error('SMTP sập');
    };
    try {
      await http().post('/api/v1/auth/forgot-password').send({ email }).expect(204);
    } finally {
      fakeMail.send = original;
    }
  });
});
