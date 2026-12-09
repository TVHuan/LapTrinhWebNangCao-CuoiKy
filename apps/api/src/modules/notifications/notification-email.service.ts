import { Inject, Injectable, Logger } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { UserStatus, type NotificationPayload } from '@ltwnc/shared';
import { I18nService } from 'nestjs-i18n';
import { Repository, type QueryRunner } from 'typeorm';
import { appConfig } from '../../config/app.config';
import { MailService } from '../../infrastructure/mail/mail.service';
import { User } from '../users/entities/user.entity';
import {
  EMAILED_NOTIFICATION_TYPES,
  notificationEmailPath,
  renderNotificationEmail,
} from './notification-email';
import { renderNotification } from './notification-renderer';

const PENDING_KEY = 'pendingNotificationEmails';
type Pending = { userId: string; payload: NotificationPayload }[];
const dataOf = (queryRunner: QueryRunner): Record<string, Pending | undefined> => queryRunner.data;

/**
 * Gửi email kèm một số loại thông báo (đơn mới, công ty được duyệt/từ chối, tin bị ẩn), theo ngôn
 * ngữ ưa thích của người nhận. Trong transaction thì chờ commit (rollback thì bỏ), giống SSE.
 */
@Injectable()
export class NotificationEmailService {
  private readonly logger = new Logger(NotificationEmailService.name);

  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    private readonly mail: MailService,
    private readonly i18n: I18nService,
    @Inject(appConfig.KEY) private readonly app: ConfigType<typeof appConfig>,
  ) {}

  sendAfterCommit(
    queryRunner: QueryRunner | undefined,
    userId: string,
    payload: NotificationPayload,
  ): void {
    if (!EMAILED_NOTIFICATION_TYPES.has(payload.type)) return;
    if (!queryRunner?.isTransactionActive) {
      this.send(userId, payload);
      return;
    }
    (dataOf(queryRunner)[PENDING_KEY] ??= []).push({ userId, payload });
  }

  /** Commit thì gửi, rollback thì chỉ xóa (gọi từ NotificationCommitSubscriber). */
  flush(queryRunner: QueryRunner | undefined, committed: boolean): void {
    if (!queryRunner) return;
    const data = dataOf(queryRunner);
    const pending = data[PENDING_KEY] ?? [];
    delete data[PENDING_KEY];
    if (committed) for (const item of pending) this.send(item.userId, item.payload);
  }

  private send(userId: string, payload: NotificationPayload): void {
    void this.deliver(userId, payload).catch((error: unknown) => {
      this.logger.warn(`Không dựng được email thông báo ${payload.type}: ${String(error)}`);
    });
  }

  private async deliver(userId: string, payload: NotificationPayload): Promise<void> {
    const user = await this.users.findOneBy({ id: userId });
    if (!user || user.status !== UserStatus.ACTIVE) return;
    const locale = user.preferredLocale;
    const { title, body } = renderNotification(payload, locale, (key, args) =>
      this.i18n.t(`notifications.${key}`, { lang: locale, args }),
    );
    this.mail.send(
      renderNotificationEmail(
        {
          to: user.email,
          name: user.name,
          title,
          body,
          url: `${this.app.frontendUrl}${notificationEmailPath(payload, locale)}`,
        },
        (key, args) => this.i18n.t(`mail.NOTIFICATION.${key}`, { lang: locale, args }),
      ),
    );
  }
}
