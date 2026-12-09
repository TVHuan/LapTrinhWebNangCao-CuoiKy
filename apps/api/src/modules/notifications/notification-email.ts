import { NotificationType, type Locale, type NotificationPayload } from '@ltwnc/shared';
import type { MailMessage } from '../../infrastructure/mail/mail.service';
import { escapeHtml } from '../applications/application-status-email';

/**
 * Loại thông báo có gửi kèm email. Đổi trạng thái đơn đã có email riêng (ApplicationStatusEmailService)
 * nên không nằm ở đây.
 */
export const EMAILED_NOTIFICATION_TYPES: ReadonlySet<NotificationType> = new Set([
  NotificationType.NEW_APPLICATION,
  NotificationType.COMPANY_APPROVED,
  NotificationType.COMPANY_REJECTED,
  NotificationType.JOB_HIDDEN,
]);

/** Trang frontend người nhận nên mở từ email. */
export function notificationEmailPath(payload: NotificationPayload, locale: Locale): string {
  switch (payload.type) {
    case NotificationType.NEW_APPLICATION:
      return `/${locale}/recruiter/applications/${payload.data.applicationId}`;
    case NotificationType.COMPANY_APPROVED:
    case NotificationType.COMPANY_REJECTED:
      return `/${locale}/recruiter/company`;
    case NotificationType.JOB_HIDDEN:
      return `/${locale}/recruiter/jobs`;
    case NotificationType.APPLICATION_STATUS_CHANGED:
      return `/${locale}/candidate/applications/${payload.data.applicationId}`;
  }
}

export interface NotificationEmailInput {
  to: string;
  name: string;
  title: string;
  body: string;
  url: string;
}

/** `t` dịch khóa trong mail.NOTIFICATION.* theo ngôn ngữ người nhận. */
export function renderNotificationEmail(
  input: NotificationEmailInput,
  t: (key: string, args?: Record<string, string>) => string,
): MailMessage {
  const text = [
    t('greeting', { name: input.name }),
    '',
    input.body,
    '',
    `${t('cta')}: ${input.url}`,
    '',
    '--',
    t('footer'),
  ].join('\n');
  const html = [
    `<p>${t('greeting', { name: escapeHtml(input.name) })}</p>`,
    `<p>${escapeHtml(input.body)}</p>`,
    `<p><a href="${escapeHtml(input.url)}">${t('cta')}</a></p>`,
    `<hr><p style="color:#888;font-size:12px">${t('footer')}</p>`,
  ].join('\n');
  return { to: input.to, subject: input.title, text, html };
}
