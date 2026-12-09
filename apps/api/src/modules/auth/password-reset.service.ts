import { Inject, Injectable, Logger } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { InjectDataSource } from '@nestjs/typeorm';
import {
  ErrorCode,
  UserStatus,
  type ForgotPasswordInput,
  type Locale,
  type ResetPasswordInput,
} from '@ltwnc/shared';
import { I18nService } from 'nestjs-i18n';
import { DataSource, IsNull, MoreThan } from 'typeorm';
import { AppException } from '../../common/exceptions/app.exception';
import { appConfig } from '../../config/app.config';
import { MailService } from '../../infrastructure/mail/mail.service';
import { escapeHtml } from '../applications/application-status-email';
import { UsersService } from '../users/users.service';
import { PasswordResetToken } from './entities/password-reset-token.entity';
import { PasswordService } from './password.service';
import { generateRefreshToken, hashRefreshToken } from './refresh-token.policy';
import { RefreshTokenService } from './refresh-token.service';

/** Link đặt lại mật khẩu có hiệu lực 30 phút. */
export const RESET_TOKEN_TTL_MINUTES = 30;

/**
 * Quên mật khẩu qua email:
 * - `request`: luôn im lặng (không lộ email có tồn tại); user tồn tại và không bị khoá thì vô hiệu
 *   các link cũ, tạo link mới và gửi email theo ngôn ngữ ưa thích.
 * - `reset`: token đúng, chưa dùng, chưa hết hạn → đặt mật khẩu mới, đánh dấu đã dùng và đăng xuất
 *   mọi thiết bị (giống đổi mật khẩu).
 */
@Injectable()
export class PasswordResetService {
  private readonly logger = new Logger(PasswordResetService.name);

  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly users: UsersService,
    private readonly passwords: PasswordService,
    private readonly refreshTokens: RefreshTokenService,
    private readonly mail: MailService,
    private readonly i18n: I18nService,
    @Inject(appConfig.KEY) private readonly app: ConfigType<typeof appConfig>,
  ) {}

  async request(input: ForgotPasswordInput): Promise<void> {
    const user = await this.users.findByEmail(input.email);
    if (!user || user.status !== UserStatus.ACTIVE) return;
    const token = generateRefreshToken();
    await this.dataSource.transaction(async (manager) => {
      const tokens = manager.getRepository(PasswordResetToken);
      await tokens.update({ userId: user.id, usedAt: IsNull() }, { usedAt: new Date() });
      await tokens.insert({
        userId: user.id,
        tokenHash: hashRefreshToken(token),
        expiresAt: new Date(Date.now() + RESET_TOKEN_TTL_MINUTES * 60_000),
        usedAt: null,
      });
    });
    this.sendEmail(user.email, user.name, user.preferredLocale, token);
  }

  async reset(input: ResetPasswordInput): Promise<void> {
    const tokenHash = hashRefreshToken(input.token);
    const newHash = await this.passwords.hash(input.newPassword);
    const userId = await this.dataSource.transaction(async (manager) => {
      const tokens = manager.getRepository(PasswordResetToken);
      const row = await tokens.findOne({
        where: { tokenHash, usedAt: IsNull(), expiresAt: MoreThan(new Date()) },
        lock: { mode: 'pessimistic_write' },
      });
      if (!row) throw new AppException(ErrorCode.AUTH_RESET_TOKEN_INVALID);
      await tokens.update({ id: row.id }, { usedAt: new Date() });
      return row.userId;
    });
    const user = await this.users.findById(userId);
    if (!user || user.status !== UserStatus.ACTIVE) {
      throw new AppException(ErrorCode.AUTH_RESET_TOKEN_INVALID);
    }
    // Thu hồi phiên trước rồi mới đặt mật khẩu, như đổi mật khẩu.
    await this.refreshTokens.revokeAllForUser(user.id);
    await this.users.setPassword(user.id, newHash);
  }

  private sendEmail(to: string, name: string, locale: Locale, token: string): void {
    const t = (key: string, args?: Record<string, string>) =>
      this.i18n.t(`mail.PASSWORD_RESET.${key}`, { lang: locale, args });
    const url = `${this.app.frontendUrl}/${locale}/reset-password?token=${encodeURIComponent(token)}`;
    const minutes = String(RESET_TOKEN_TTL_MINUTES);
    const text = [
      t('greeting', { name }),
      '',
      t('body', { minutes }),
      '',
      `${t('cta')}: ${url}`,
      '',
      t('ignore'),
      '',
      '--',
      t('footer'),
    ].join('\n');
    const html = [
      `<p>${t('greeting', { name: escapeHtml(name) })}</p>`,
      `<p>${t('body', { minutes })}</p>`,
      `<p><a href="${escapeHtml(url)}">${t('cta')}</a></p>`,
      `<p>${t('ignore')}</p>`,
      `<hr><p style="color:#888;font-size:12px">${t('footer')}</p>`,
    ].join('\n');
    try {
      this.mail.send({ to, subject: t('subject'), text, html });
    } catch (error) {
      this.logger.warn(`Không gửi được email đặt lại mật khẩu: ${String(error)}`);
    }
  }
}
